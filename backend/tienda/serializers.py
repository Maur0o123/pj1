from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework.exceptions import AuthenticationFailed
from django.contrib.auth.models import User
from django.db.models import Avg, Sum
from django.utils import timezone
from .models import (
    Profile, Producto, Plan, Suscripcion, Carrito, CarritoItem,
    Pedido, PedidoItem, Review, Noticia, Notificacion,
    ProductoImagen, Clase, Entrenador, Gasto, HistorialAcceso
)

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        token['is_superuser'] = user.is_superuser
        token['is_staff'] = user.is_staff
        token['user_id'] = user.id
        profile = getattr(user, 'profile', None)
        if user.is_superuser: token['role'] = 'admin'
        elif profile and getattr(profile, 'role', None): token['role'] = profile.role
        else: token['role'] = 'cliente'
        return token

    def validate(self, attrs):
        username = attrs.get(self.username_field)
        if username:
            user = User.objects.filter(username=username).first()
            if user and not user.is_active:
                raise AuthenticationFailed("CUENTA_DESACTIVADA")
        
        return super().validate(attrs)

class RegisterSerializer(serializers.ModelSerializer):
    password2 = serializers.CharField(write_only=True)
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password2']
    def validate(self, data):
        if data['password'] != data['password2']: raise serializers.ValidationError("Las contraseñas no coinciden")
        return data
    def create(self, validated_data):
        rut = self.context.get('rut')
        if rut and Profile.objects.filter(rut=rut).exists(): raise serializers.ValidationError({"rut": "Este RUT ya está registrado"})
        user = User.objects.create_user(
            username=validated_data['username'], email=validated_data['email'], password=validated_data['password'],
            first_name=self.context.get('nombre') or '', last_name=self.context.get('apellidos') or ''
        )
        Profile.objects.create(
            user=user, nombre=self.context.get('nombre'), apellidos=self.context.get('apellidos'),
            rut=rut, numero_personal=self.context.get('numero_personal'), numero_emergencia=self.context.get('numero_emergencia')
        )
        return user

class ProfileSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    rut = serializers.CharField(required=True)
    class Meta:
        model = Profile
        fields = ['id', 'username', 'email', 'avatar', 'nombre', 'apellidos', 'rut', 'numero_personal', 'numero_emergencia', 'role']
    def update(self, instance, validated_data):
        instance.nombre = validated_data.get('nombre', instance.nombre)
        instance.apellidos = validated_data.get('apellidos', instance.apellidos)
        instance.numero_personal = validated_data.get('numero_personal', instance.numero_personal)
        instance.numero_emergencia = validated_data.get('numero_emergencia', instance.numero_emergencia)
        instance.role = validated_data.get('role', instance.role)
        if 'avatar' in validated_data: instance.avatar = validated_data['avatar']
        if 'rut' in validated_data: instance.rut = validated_data['rut']
        instance.save()
        user = instance.user
        if self.initial_data.get('email') and user.email != self.initial_data.get('email'): user.email = self.initial_data.get('email')
        if instance.role == 'admin': user.is_staff = user.is_superuser = True
        elif instance.role == 'contadora':
            user.is_staff = True
            user.is_superuser = False
        else: user.is_staff = user.is_superuser = False
        user.save()
        return instance

class ProductoImagenSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductoImagen
        fields = ['id', 'imagen']

class ProductoSerializer(serializers.ModelSerializer):
    rating_promedio = serializers.SerializerMethodField()
    total_vendidos = serializers.SerializerMethodField()
    precio_final = serializers.SerializerMethodField()
    veces_vendido = serializers.IntegerField(read_only=True) 
    imagenes = ProductoImagenSerializer(many=True, read_only=True)
    
    class Meta:
        model = Producto
        fields = '__all__'

    def get_rating_promedio(self, obj):
        promedio = obj.reviews.aggregate(Avg('rating'))['rating__avg']
        return round(promedio, 1) if promedio else 0
    def get_total_vendidos(self, obj):
        total = obj.pedidoitem_set.filter(pedido__estado='PAGADO').aggregate(Sum('cantidad'))['cantidad__sum']
        return total or 0
    def get_precio_final(self, obj):
        if obj.porcentaje_descuento > 0: return int(obj.precio - (obj.precio * obj.porcentaje_descuento / 100))
        return obj.precio

class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plan
        fields = '__all__'

class SuscripcionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)
    class Meta:
        model = Suscripcion
        fields = ['id', 'plan', 'fecha_inicio', 'fecha_vencimiento', 'activa', 'orden_compra']

class CarritoItemSerializer(serializers.ModelSerializer):
    nombre_producto = serializers.CharField(source='producto.nombre', read_only=True)
    precio_producto = serializers.IntegerField(source='producto.precio', read_only=True)
    imagen_producto = serializers.ImageField(source='producto.imagen', read_only=True)
    stock_producto = serializers.IntegerField(source='producto.stock', read_only=True)
    porcentaje_descuento = serializers.IntegerField(source='producto.porcentaje_descuento', read_only=True)
    precio_final = serializers.SerializerMethodField()
    subtotal = serializers.IntegerField(read_only=True)
    class Meta:
        model = CarritoItem
        fields = ['id', 'producto', 'nombre_producto', 'precio_producto', 'imagen_producto', 'stock_producto', 'cantidad', 'subtotal', 'porcentaje_descuento', 'precio_final']
    def get_precio_final(self, obj):
        if obj.producto.porcentaje_descuento > 0: return int(obj.producto.precio - (obj.producto.precio * obj.producto.porcentaje_descuento / 100))
        return obj.producto.precio

class CarritoSerializer(serializers.ModelSerializer):
    items = CarritoItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()
    class Meta:
        model = Carrito
        fields = ['id', 'user', 'items', 'total']
    def get_total(self, obj): return sum(item.subtotal for item in obj.items.all())

class PedidoItemSerializer(serializers.ModelSerializer):
    nombre_producto = serializers.CharField(source='producto.nombre', read_only=True)
    imagen_producto = serializers.ImageField(source='producto.imagen', read_only=True)
    class Meta:
        model = PedidoItem
        fields = ['id', 'producto', 'nombre_producto', 'imagen_producto', 'cantidad', 'precio_al_momento_compra']

class PedidoSerializer(serializers.ModelSerializer):
    items = PedidoItemSerializer(many=True, read_only=True)
    class Meta:
        model = Pedido
        fields = ['id', 'user', 'orden_compra', 'monto_total', 'creado_en', 'estado', 'items']

class ReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    class Meta:
        model = Review
        fields = ['id', 'producto', 'user', 'username', 'rating', 'comentario', 'creado_en', 'is_visible']
        read_only_fields = ('user', 'producto')

class NoticiaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Noticia
        fields = '__all__'

class ClaseSerializer(serializers.ModelSerializer):
    nombre_cliente = serializers.CharField(source='cliente.profile.nombre', read_only=True)
    apellido_cliente = serializers.CharField(source='cliente.profile.apellidos', read_only=True)
    class Meta:
        model = Clase
        fields = ['id', 'cliente', 'nombre_cliente', 'apellido_cliente', 'fecha', 'hora_inicio', 'hora_fin', 'actividad', 'realizada']

class NotificacionSerializer(serializers.ModelSerializer):
    leida = serializers.SerializerMethodField()
    class Meta:
        model = Notificacion
        fields = ['id', 'titulo', 'mensaje', 'tipo', 'creado_en', 'leida']
    def get_leida(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated: return obj.leido_por.filter(id=request.user.id).exists()
        return False

class EntrenadorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Entrenador
        fields = '__all__'

class GastoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Gasto
        fields = '__all__'

class HistorialAccesoSerializer(serializers.ModelSerializer):
    hora = serializers.SerializerMethodField()
    class Meta:
        model = HistorialAcceso
        fields = ['id', 'nombre_registrado', 'rut_ingresado', 'hora', 'estado', 'motivo', 'fecha_hora']
    def get_hora(self, obj): return timezone.localtime(obj.fecha_hora).strftime('%H:%M')