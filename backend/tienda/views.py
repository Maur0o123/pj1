import json
from django.shortcuts import get_object_or_404
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny, IsAuthenticatedOrReadOnly
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.views import TokenObtainPairView
from django.db.models import Sum, Q, F, Count, Max
from django.utils import timezone
from django.db.models.functions import TruncMonth, TruncDate
from datetime import timedelta

from .models import (
    Profile, Producto, Plan, Suscripcion, Carrito, CarritoItem,
    Pedido, PedidoItem, Review, Noticia, Notificacion, ProductoImagen, 
    Clase, Entrenador, Gasto, HistorialAcceso
)
from .serializers import (
    RegisterSerializer, ProfileSerializer, MyTokenObtainPairSerializer, 
    ProductoSerializer, PlanSerializer, SuscripcionSerializer, 
    CarritoSerializer,
    PedidoSerializer, ReviewSerializer, NoticiaSerializer, NotificacionSerializer, 
    ClaseSerializer, EntrenadorSerializer, GastoSerializer, HistorialAccesoSerializer
)
from .utils import render_to_pdf 

def formato_clp(valor):
    if valor is None:
        return "0"
    return "{:,.0f}".format(valor).replace(",", ".")

class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer

class RegisterView(APIView):
    def post(self, request):
        data = request.data
        serializer = RegisterSerializer(data=data, context=data)
        if serializer.is_valid():
            serializer.save()
            return Response({"message": "Usuario creado correctamente"}, status=201)
        return Response(serializer.errors, status=400)

class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    
    def get_object(self, user):
        try:
            return Profile.objects.get(user=user)
        except Profile.DoesNotExist:
            return None
        
    def get(self, request):
        profile = self.get_object(request.user)
        if not profile:
            return Response({"error": "Perfil no encontrado"}, status=404)
        return Response(ProfileSerializer(profile).data)
        
    def patch(self, request):
        profile = self.get_object(request.user)
        if not profile:
            return Response({"error": "Perfil no encontrado"}, status=404)
        serializer = ProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)

class UserAdminViewSet(viewsets.ModelViewSet):
    queryset = Profile.objects.all()
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = Profile.objects.all()
        plan_nombre = self.request.query_params.get('plan_nombre')
        
        if plan_nombre:
            queryset = queryset.filter(
                user__suscripciones__activa=True,
                user__suscripciones__plan__nombre__iexact=plan_nombre
            ).distinct()
            
        return queryset

    def list(self, request, *args, **kwargs):
        if not request.user.is_staff:
            return Response(status=403)
        
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        data = []
        ahora = timezone.now()

        for profile, ser_data in zip(queryset, serializer.data):
            ser_data['activo'] = profile.user.is_active
        
            suscripcion = Suscripcion.objects.filter(
                user=profile.user, 
                activa=True, 
                fecha_vencimiento__gte=ahora
            ).first()
            
            if suscripcion:
                ser_data['plan_nombre'] = suscripcion.plan.nombre
            else:
                ser_data['plan_nombre'] = None

            data.append(ser_data)
        return Response(data)
        
    def get_object(self):
        user_id = self.kwargs.get('pk')
        return get_object_or_404(Profile, user__id=user_id)
        
    def update(self, request, *args, **kwargs):
        profile = self.get_object()
        is_active = request.data.get('is_active')
        if is_active is not None:
            profile.user.is_active = is_active
            profile.user.save()
        
        role = request.data.get('role')
        if role:
            profile.role = role
            if role == 'admin':
                profile.user.is_staff = True
                profile.user.is_superuser = True
            elif role == 'contadora':
                profile.user.is_staff = True
                profile.user.is_superuser = False
            else:
                profile.user.is_staff = False
                profile.user.is_superuser = False
            profile.user.save()
            profile.save()
            
        serializer = self.get_serializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated]) 
def verificar_acceso(request):
    rut = request.data.get('rut')
    if not rut:
        return Response({"error": "RUT es requerido"}, status=status.HTTP_400_BAD_REQUEST)
    
    usuario_obj = None
    nombre_registrado = "Desconocido"
    estado_acceso = "Rechazado"
    motivo_acceso = "Usuario no encontrado"
    
    response_data = {}
    http_status = status.HTTP_404_NOT_FOUND

    try:
        perfil = Profile.objects.get(rut=rut)
        user = perfil.user
        
        usuario_obj = user
        nombre_registrado = f"{perfil.nombre} {perfil.apellidos}"
        
        suscripcion = Suscripcion.objects.filter(user=user, activa=True, fecha_vencimiento__gte=timezone.now()).first()
        cuenta_activa = user.is_active
        tiene_plan = suscripcion is not None

        if cuenta_activa and tiene_plan:
            estado_acceso = "Aprobado"
            motivo_acceso = "OK"
        elif not cuenta_activa:
            motivo_acceso = "Cuenta Inactiva"
        elif not tiene_plan:
            motivo_acceso = "Sin Plan Vigente"

        response_data = {
            "nombre": nombre_registrado,
            "avatar": perfil.avatar.url if perfil.avatar else None,
            "activo": cuenta_activa,
            "tiene_plan": tiene_plan,
            "plan_nombre": suscripcion.plan.nombre if suscripcion else None,
            "vencimiento": suscripcion.fecha_vencimiento if suscripcion else None
        }
        http_status = status.HTTP_200_OK

    except Profile.DoesNotExist:
        response_data = {"error": "Usuario no encontrado"}
        http_status = status.HTTP_404_NOT_FOUND

    HistorialAcceso.objects.create(
        usuario=usuario_obj,
        rut_ingresado=rut,
        nombre_registrado=nombre_registrado,
        estado=estado_acceso,
        motivo=motivo_acceso
    )

    return Response(response_data, status=http_status)


class ProductoViewSet(viewsets.ModelViewSet):
    serializer_class = ProductoSerializer

    def get_queryset(self):
        queryset = Producto.objects.filter(eliminado=False)

        queryset = queryset.annotate(veces_vendido=Count('pedidoitem'))

        if self.request.user.is_staff:
            pass
        else:
            queryset = queryset.filter(activo=True)

    
        categoria = self.request.query_params.get('categoria')
        if categoria:
            queryset = queryset.filter(categoria=categoria)
        
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(nombre__icontains=search)
            
        min_price = self.request.query_params.get('min_price')
        if min_price:
            queryset = queryset.filter(precio__gte=min_price)
            
        max_price = self.request.query_params.get('max_price')
        if max_price:
            queryset = queryset.filter(precio__lte=max_price)
            
        oferta = self.request.query_params.get('oferta')
        if oferta == 'true':
            queryset = queryset.filter(porcentaje_descuento__gt=0)
        
        return queryset.order_by('-creado_en')

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        producto = serializer.save()
        imagenes = request.FILES.getlist('imagenes_extra')
        for img in imagenes:
            ProductoImagen.objects.create(producto=producto, imagen=img)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        descuento_anterior = instance.porcentaje_descuento
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        producto = serializer.save()

        if producto.porcentaje_descuento > 0 and producto.porcentaje_descuento != descuento_anterior:
            Notificacion.objects.create(
                titulo="¡Oferta Flash! 🔥", 
                mensaje=f"El producto '{producto.nombre}' ahora tiene un {producto.porcentaje_descuento}% de descuento.", 
                tipo="exito", 
                usuario_destino=None
            )

        ids_json = request.data.get('ids_json') 
        if ids_json:
            try:
                ids_eliminar = json.loads(ids_json)
                ids_enteros = [int(id_str) for id_str in ids_eliminar if str(id_str).isdigit()]
                if ids_enteros:
                    ProductoImagen.objects.filter(id__in=ids_enteros, producto=producto).delete()
            except:
                pass
            
        clear_main = request.data.get('clear_main_image') == 'true'
        if clear_main and 'imagen' not in request.FILES:
            if producto.imagen:
                producto.imagen.delete(save=False) 
            producto.imagen = None
            producto.save(update_fields=['imagen']) 
        
        imagenes = request.FILES.getlist('imagenes_extra')
        for img in imagenes:
            ProductoImagen.objects.create(producto=producto, imagen=img)
        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        
        tiene_ventas = PedidoItem.objects.filter(producto=instance).exists()

        if tiene_ventas:
            instance.eliminado = True
            instance.activo = False
            instance.save()
            return Response(status=status.HTTP_204_NO_CONTENT)
        else:
            self.perform_destroy(instance)
            return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def obtener_carrito(request):
    carrito, created = Carrito.objects.get_or_create(user=request.user)
    serializer = CarritoSerializer(carrito)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def agregar_al_carrito(request):
    producto_id = request.data.get('producto_id')
    cantidad = int(request.data.get('cantidad', 1))
    try:
        producto = Producto.objects.get(id=producto_id)
    except Producto.DoesNotExist:
        return Response({"error": "Producto no encontrado"}, status=404)
        
    carrito, _ = Carrito.objects.get_or_create(user=request.user)
    carrito_item, created = CarritoItem.objects.get_or_create(carrito=carrito, producto=producto)
    
    if not created:
        carrito_item.cantidad += cantidad
    else:
        carrito_item.cantidad = cantidad
    carrito_item.save()
    
    serializer = CarritoSerializer(carrito)
    return Response(serializer.data, status=201)

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def actualizar_item_carrito(request, item_id):
    try:
        item = CarritoItem.objects.get(id=item_id, carrito__user=request.user)
    except CarritoItem.DoesNotExist:
        return Response({"error": "Item no encontrado"}, status=404)
        
    cantidad = int(request.data.get('cantidad', item.cantidad))
    if cantidad <= 0:
        item.delete()
    else:
        item.cantidad = cantidad
        item.save()
        
    carrito = Carrito.objects.get(user=request.user)
    return Response(CarritoSerializer(carrito).data)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def eliminar_item_carrito(request, item_id):
    try:
        item = CarritoItem.objects.get(id=item_id, carrito__user=request.user)
    except CarritoItem.DoesNotExist:
        return Response({"error": "Item no encontrado"}, status=404)
    item.delete()
    carrito = Carrito.objects.get(user=request.user)
    return Response(CarritoSerializer(carrito).data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def vaciar_carrito(request):
    try:
        carrito = Carrito.objects.get(user=request.user)
        carrito.items.all().delete()
        return Response(CarritoSerializer(carrito).data, status=200)
    except:
        return Response({"error": "Error"}, status=500)

class PlanViewSet(viewsets.ModelViewSet):
    queryset = Plan.objects.all()
    serializer_class = PlanSerializer
    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticatedOrReadOnly()]
        else:
            return [IsAdminUser()]

class MiPlanView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        suscripcion = Suscripcion.objects.filter(user=request.user, activa=True).order_by('-fecha_vencimiento').first()
        
        if not suscripcion:
            return Response(None, status=status.HTTP_200_OK)

        ahora = timezone.now()
        tiempo_restante = suscripcion.fecha_vencimiento - ahora
        
        if suscripcion.plan.tipo_duracion == 'minutos':
            umbral = timedelta(minutes=1)
            titulo = "¡Queda 1 minuto!"
            mensaje = "Quedan menos de 60 segundos de prueba."
            lapso_no_repetir = timedelta(minutes=2)
        else:
            umbral = timedelta(days=1) 
            titulo = "¡Tu plan vence en 24hs!"
            mensaje = "Tu suscripción finaliza en menos de un día. ¡Renueva ahora!"
            lapso_no_repetir = timedelta(hours=20)

        if timedelta(seconds=0) < tiempo_restante <= umbral:
            ya_notificado = Notificacion.objects.filter(
                usuario_destino=request.user,
                titulo=titulo,
                creado_en__gte=ahora - lapso_no_repetir
            ).exists()

            if not ya_notificado:
                Notificacion.objects.create(
                    usuario_destino=request.user,
                    titulo=titulo,
                    mensaje=mensaje,
                    tipo="alerta"
                )

        serializer = SuscripcionSerializer(suscripcion)
        data = serializer.data
        
        segundos_restantes = tiempo_restante.total_seconds()
        data['dias_restantes'] = tiempo_restante.days
        
        if suscripcion.plan.tipo_duracion == 'minutos':
            data['por_vencer'] = 0 < segundos_restantes < 60
        else:
            data['por_vencer'] = 0 <= tiempo_restante.days <= 5
            
        return Response(data)

class HistorialPlanesView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        suscripciones = Suscripcion.objects.filter(user=request.user).order_by('-fecha_inicio')
        serializer = SuscripcionSerializer(suscripciones, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

class HistorialPedidosView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        pedidos = Pedido.objects.filter(user=request.user).order_by('-creado_en')
        serializer = PedidoSerializer(pedidos, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def descargar_boleta(request, pedido_id):
    pedido = get_object_or_404(Pedido, id=pedido_id)
    if pedido.user != request.user and not request.user.is_staff:
        return Response({"error": "No autorizado"}, status=status.HTTP_403_FORBIDDEN)
    
    items_formateados = []
    for item in pedido.items.all():
        precio_pagado = item.precio_al_momento_compra
        descuento = item.descuento_aplicado
        cantidad = item.cantidad
        subtotal = precio_pagado * cantidad
        
        precio_normal = precio_pagado
        if descuento > 0:
            precio_normal = round(precio_pagado / (1 - (descuento / 100)))
        
        items_formateados.append({
            'nombre': item.producto.nombre,
            'cantidad': cantidad,
            'precio_normal': formato_clp(precio_normal),
            'precio_final': formato_clp(precio_pagado),
            'descuento': descuento,
            'subtotal': formato_clp(subtotal)
        })

    monto_total = pedido.monto_total
    monto_neto = int(round(monto_total / 1.19))
    monto_iva = monto_total - monto_neto

    context = {
        'pedido': pedido,
        'items_tabla': items_formateados, 
        'total_formateado': formato_clp(monto_total),
        'neto_formateado': formato_clp(monto_neto),
        'iva_formateado': formato_clp(monto_iva),
    }
    
    pdf = render_to_pdf('tienda/boleta.html', context)
    return pdf

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def descargar_boleta_plan(request, suscripcion_id):
    suscripcion = get_object_or_404(Suscripcion, id=suscripcion_id)
    if suscripcion.user != request.user and not request.user.is_staff:
        return Response({"error": "No autorizado"}, status=status.HTTP_403_FORBIDDEN)
    
    precio_neto = int(suscripcion.plan.precio)
    precio_iva = int(round(precio_neto * 0.19))
    precio_total = precio_neto + precio_iva

    context = { 
        'suscripcion': suscripcion,
        'precio_neto': precio_neto,
        'precio_iva': precio_iva,
        'precio_total': precio_total
    }

    try:
        pdf = render_to_pdf('tienda/boleta_plan.html', context)
        return pdf
    except:
        return Response({"error": "Plantilla no encontrada"}, status=500)

@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticatedOrReadOnly]) 
def product_reviews(request, producto_id):
    producto = get_object_or_404(Producto, id=producto_id)
    if request.method == 'GET':
        if request.user.is_authenticated and request.user.is_staff:
            reviews = Review.objects.filter(producto=producto).order_by('-creado_en')
        else:
            reviews = Review.objects.filter(producto=producto, is_visible=True).order_by('-creado_en')
        return Response(ReviewSerializer(reviews, many=True, context={'request': request}).data)
    elif request.method == 'POST':
        user = request.user
        total_comprados = PedidoItem.objects.filter(pedido__user=user, pedido__estado='PAGADO', producto=producto).aggregate(total=Sum('cantidad'))['total'] or 0
        total_resenas = Review.objects.filter(producto=producto, user=user).count()
        if total_resenas >= total_comprados:
            return Response({"error": "Compra de nuevo para opinar otra vez."}, status=400)
        serializer = ReviewSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=user, producto=producto)
            return Response(serializer.data, status=201)
        return Response(serializer.errors, status=400)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_can_review(request, producto_id):
    producto = get_object_or_404(Producto, id=producto_id)
    user = request.user
    total_comprados = PedidoItem.objects.filter(pedido__user=user, pedido__estado='PAGADO', producto=producto).aggregate(total=Sum('cantidad'))['total'] or 0
    total_resenas = Review.objects.filter(producto=producto, user=user).count()
    return Response({ "can_review": total_resenas < total_comprados, "comprados": total_comprados, "resenas": total_resenas })

@api_view(['PATCH'])
@permission_classes([IsAdminUser]) 
def moderate_review_detail(request, review_id):
    review = get_object_or_404(Review, id=review_id)
    serializer = ReviewSerializer(review, data=request.data, partial=True, context={'request': request})
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=400)

class NoticiaViewSet(viewsets.ModelViewSet):
    queryset = Noticia.objects.all().order_by('-creado_en')
    serializer_class = NoticiaSerializer
    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]
        else:
            return [IsAdminUser()]

class NotificacionViewSet(viewsets.ModelViewSet):
    queryset = Notificacion.objects.all().order_by('-creado_en')
    serializer_class = NotificacionSerializer
    pagination_class = None 
    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'marcar_todas_leidas']:
            return [IsAuthenticated()] 
        return [IsAdminUser()]
    
    def get_queryset(self):
        if self.request.user.is_staff:
            return Notificacion.objects.all().order_by('-creado_en')
        return Notificacion.objects.filter(Q(usuario_destino__isnull=True) | Q(usuario_destino=self.request.user)).order_by('-creado_en')
    
    @action(detail=False, methods=['post'])
    def marcar_todas_leidas(self, request):
        qs = self.get_queryset().exclude(leido_por=request.user)
        for notif in qs:
            notif.leido_por.add(request.user)
        return Response({"status": "ok"})

class EntrenadorViewSet(viewsets.ModelViewSet):
    queryset = Entrenador.objects.all().order_by('-creado_en')
    serializer_class = EntrenadorSerializer
    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]
        return [IsAdminUser()]

class ClaseViewSet(viewsets.ModelViewSet):
    serializer_class = ClaseSerializer
    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsAdminUser()] 

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            cliente_id = self.request.query_params.get('cliente_id')
            if cliente_id:
                return Clase.objects.filter(cliente__id=cliente_id).order_by('fecha', 'hora_inicio')
            return Clase.objects.all().order_by('fecha', 'hora_inicio')
        return Clase.objects.filter(cliente=user).order_by('fecha', 'hora_inicio')

    def perform_create(self, serializer):
        clase = serializer.save()
        Notificacion.objects.create(
            usuario_destino=clase.cliente, 
            titulo="Nueva Clase Agendada", 
            mensaje=f"Clase de {clase.actividad} el {clase.fecha} a las {clase.hora_inicio}.", 
            tipo="exito"
        )

    def perform_update(self, serializer):
        clase = serializer.save()
        Notificacion.objects.create(
            usuario_destino=clase.cliente, 
            titulo="Cambio de Horario", 
            mensaje=f"Tu clase del {clase.fecha} ha sido actualizada.", 
            tipo="alerta"
        )

class GastoViewSet(viewsets.ModelViewSet):
    queryset = Gasto.objects.all().order_by('-fecha', '-creado_en')
    serializer_class = GastoSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(registrado_por=self.request.user)

class DashboardContadoraView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.profile.role not in ['admin', 'contadora']:
            return Response({"error": "No autorizado"}, status=403)

        rango = request.query_params.get('rango', 'anio')
        hoy = timezone.now()
        
        fecha_inicio = hoy.replace(month=1, day=1, hour=0, minute=0, second=0)
        trunc_func = TruncMonth      
        date_format_str = "%Y-%m"    

        if rango == 'semana':
            fecha_inicio = hoy - timedelta(days=6)
            trunc_func = TruncDate       
            date_format_str = "%Y-%m-%d" 
        elif rango == 'mes':
            fecha_inicio = hoy - timedelta(days=30)
        elif rango == 'trimestre':
            fecha_inicio = hoy - timedelta(days=90)
        elif rango == 'anio':
            fecha_inicio = hoy.replace(month=1, day=1)
        elif rango == 'todo':
            fecha_inicio = hoy - timedelta(days=365*5)

        pedidos = Pedido.objects.filter(estado='PAGADO', creado_en__gte=fecha_inicio)
        total_productos = pedidos.aggregate(total=Sum('monto_total'))['total'] or 0
        
        suscripciones = Suscripcion.objects.filter(fecha_inicio__gte=fecha_inicio)
        total_planes = sum([s.plan.precio for s in suscripciones])
        
        ingreso_total = total_productos + total_planes
        
        gastos = Gasto.objects.filter(fecha__gte=fecha_inicio)
        total_gastos = gastos.aggregate(total=Sum('monto'))['total'] or 0
        
        utilidad_neta = ingreso_total - total_gastos

        ultimos_pedidos = Pedido.objects.filter(estado='PAGADO')\
            .select_related('user__profile')\
            .prefetch_related('items__producto')\
            .order_by('-creado_en')[:5]
            
        pedidos_recientes_data = []
        for p in ultimos_pedidos:
            nombre_cliente = "Cliente Eliminado"
            if p.user:
                if hasattr(p.user, 'profile'):
                    nombre_cliente = f"{p.user.profile.nombre} {p.user.profile.apellidos}"
                else:
                    nombre_cliente = p.user.username
            
            lista_productos = [item.producto.nombre for item in p.items.all()]
            productos_str = ", ".join(lista_productos)
            
            if len(productos_str) > 40:
                productos_str = productos_str[:37] + "..."

            pedidos_recientes_data.append({
                "id": p.id,
                "monto_total": p.monto_total,
                "cliente_nombre": nombre_cliente,
                "productos_nombres": productos_str,
                "fecha": p.creado_en
            })

        ultimas_suscripciones = Suscripcion.objects.select_related('plan', 'user__profile').order_by('-fecha_inicio')[:5]
        planes_recientes_data = []
        for s in ultimas_suscripciones:
            nombre = s.user.username
            if hasattr(s.user, 'profile'): nombre = f"{s.user.profile.nombre} {s.user.profile.apellidos}"
            planes_recientes_data.append({
                "id": s.id, "plan_nombre": s.plan.nombre, "cliente_nombre": nombre, "monto": s.plan.precio
            })

        timeline = {}
        ventas_por_periodo = pedidos.annotate(period=trunc_func('creado_en')).values('period').annotate(total=Sum('monto_total'))
        for v in ventas_por_periodo:
            if v['period']:
                key = v['period'].strftime(date_format_str)
                if key not in timeline: timeline[key] = {"ingresos": 0, "gastos": 0}
                timeline[key]["ingresos"] += (v['total'] or 0)

        planes_por_periodo = suscripciones.annotate(period=trunc_func('fecha_inicio')).values('period').annotate(total=Sum('plan__precio'))
        for p in planes_por_periodo:
            if p['period']:
                key = p['period'].strftime(date_format_str)
                if key not in timeline: timeline[key] = {"ingresos": 0, "gastos": 0}
                timeline[key]["ingresos"] += (p['total'] or 0)

        if rango == 'semana':
             gasto_expression = F('fecha') 
        else:
             gasto_expression = trunc_func('fecha')

        gastos_por_periodo = gastos.annotate(period=gasto_expression).values('period').annotate(total=Sum('monto'))
        for g in gastos_por_periodo:
            if g['period']:
                key = g['period'].strftime(date_format_str)
                if key not in timeline: timeline[key] = {"ingresos": 0, "gastos": 0}
                timeline[key]["gastos"] += (g['total'] or 0)

        grafico_data = [
            {"fecha_eje": k, "ingresos": v["ingresos"], "gastos": v["gastos"]} 
            for k, v in sorted(timeline.items())
        ]

        data = {
            "rango_aplicado": rango,
            "resumen": {
                "ingresos_totales": ingreso_total,
                "gastos_totales": total_gastos,
                "utilidad_neta": utilidad_neta,
                "ingresos_productos": total_productos,
                "ingresos_planes": total_planes,
            },
            "grafico": grafico_data,
            "recientes": {
                "pedidos": pedidos_recientes_data,
                "planes": planes_recientes_data
            }
        }
        return Response(data)

class ReporteMensualView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not hasattr(request.user, 'profile') or request.user.profile.role not in ['admin', 'contadora']:
            return Response({"error": "No autorizado"}, status=403)

        try:
            mes = int(request.query_params.get('mes', timezone.now().month))
            anio = int(request.query_params.get('anio', timezone.now().year))
        except ValueError:
            return Response({"error": "Parámetros inválidos"}, status=400)

        pedidos = Pedido.objects.filter(estado='PAGADO', creado_en__month=mes, creado_en__year=anio)\
            .select_related('user__profile').prefetch_related('items__producto')
        
        suscripciones = Suscripcion.objects.filter(fecha_inicio__month=mes, fecha_inicio__year=anio)\
            .select_related('user__profile', 'plan')
        
        gastos_qs = Gasto.objects.filter(fecha__month=mes, fecha__year=anio)\
            .select_related('registrado_por__profile')
        
        items_mes = PedidoItem.objects.filter(
            pedido__estado='PAGADO', pedido__creado_en__month=mes, pedido__creado_en__year=anio
        )
        
        stats_productos = items_mes.values('producto__nombre', 'producto__id').annotate(
            total_vendido=Sum('cantidad'),
            total_ingresos=Sum(F('cantidad') * F('precio_al_momento_compra'))
        )
        top_prod = list(stats_productos.order_by('-total_vendido')[:5])
        bottom_prod = list(stats_productos.order_by('total_vendido')[:5])

        stats_planes = suscripciones.values('plan__nombre', 'plan__id').annotate(
            total_vendido=Count('id'),
            total_ingresos=Sum('plan__precio')
        )
        top_planes = list(stats_planes.order_by('-total_vendido')[:5])
        bottom_planes = list(stats_planes.order_by('total_vendido')[:5])

        movimientos = []

        for p in pedidos:
            nombre_usuario = "Usuario eliminado"
            if p.user:
                if hasattr(p.user, 'profile'):
                    nombre_usuario = f"{p.user.profile.nombre} {p.user.profile.apellidos}"
                else:
                    nombre_usuario = p.user.username
            
            items_orden = p.items.all()
            productos_nombres = ", ".join([f"{item.producto.nombre} (x{item.cantidad})" for item in items_orden])
            cantidad_total = sum([item.cantidad for item in items_orden])

            movimientos.append({
                "id": f"PED-{p.id}",
                "fecha": p.creado_en.date(),
                "descripcion": f"Orden #{p.orden_compra}",
                "usuario_nombre": nombre_usuario,
                "producto_nombre": productos_nombres,
                "tipo": "INGRESO",
                "categoria": "Producto",
                "monto": p.monto_total,
                "cantidad_items": cantidad_total,
                "estado_suscripcion": "N/A",
                "vencimiento": None
            })
        
        ahora = timezone.now()
        for s in suscripciones:
            nombre_usuario = "Usuario eliminado"
            if s.user:
                if hasattr(s.user, 'profile'):
                    nombre_usuario = f"{s.user.profile.nombre} {s.user.profile.apellidos}"
                else:
                    nombre_usuario = s.user.username
            
            estado_plan = "Activo" if s.activa and s.fecha_vencimiento > ahora else "Inactivo"

            movimientos.append({
                "id": f"SUS-{s.id}",
                "fecha": s.fecha_inicio.date(),
                "descripcion": f"Suscripción Mensual",
                "usuario_nombre": nombre_usuario,
                "producto_nombre": s.plan.nombre,
                "tipo": "INGRESO",
                "categoria": "Plan",
                "monto": int(s.plan.precio),
                "cantidad_items": 1,
                "estado_suscripcion": estado_plan,
                "vencimiento": s.fecha_vencimiento
            })

        for g in gastos_qs:
            registrado_por = "Sistema"
            if g.registrado_por:
                if hasattr(g.registrado_por, 'profile'):
                    registrado_por = f"{g.registrado_por.profile.nombre} {g.registrado_por.profile.apellidos}"
                else:
                    registrado_por = g.registrado_por.username
            movimientos.append({
                "id": f"GAS-{g.id}",
                "fecha": g.fecha,
                "descripcion": g.descripcion,
                "usuario_nombre": registrado_por,
                "producto_nombre": g.tipo,
                "tipo": "EGRESO",
                "categoria": "Gasto Operativo",
                "monto": g.monto,
                "cantidad_items": 0,
                "estado_suscripcion": "N/A",
                "vencimiento": None
            })

        total_ingresos = sum(m['monto'] for m in movimientos if m['tipo'] == 'INGRESO')
        total_egresos = sum(m['monto'] for m in movimientos if m['tipo'] == 'EGRESO')
        balance = total_ingresos - total_egresos
        movimientos_ordenados = sorted(movimientos, key=lambda x: x['fecha'], reverse=True)

        return Response({
            "periodo": f"{mes}-{anio}",
            "resumen": {
                "total_ingresos": total_ingresos,
                "total_egresos": total_egresos,
                "balance": balance
            },
            "stats_productos": { "top": top_prod, "bottom": bottom_prod },
            "stats_planes": { "top": top_planes, "bottom": bottom_planes },
            "movimientos": movimientos_ordenados
        })

class InventarioValoradoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.profile.role not in ['admin', 'contadora']:
            return Response({"error": "No autorizado"}, status=403)

        productos = Producto.objects.annotate(
            valor_total=F('precio') * F('stock')
        ).filter(activo=True)

        total_valor = productos.aggregate(sum_valor=Sum('valor_total'))['sum_valor'] or 0
        total_items = productos.aggregate(sum_stock=Sum('stock'))['sum_stock'] or 0

        por_categoria = productos.values('categoria').annotate(
            valor=Sum('valor_total'),
            cantidad=Sum('stock')
        ).order_by('-valor')

        top_valorados = productos.order_by('-valor_total')[:10]
        
        tabla_productos = []
        for p in top_valorados:
            tabla_productos.append({
                "id": p.id,
                "nombre": p.nombre,
                "categoria": p.categoria,
                "precio": p.precio,
                "stock": p.stock,
                "valor_total": p.precio * p.stock
            })

        return Response({
            "kpi": {
                "valor_total_inventario": total_valor,
                "unidades_totales": total_items,
                "categorias_count": por_categoria.count()
            },
            "categorias": list(por_categoria),
            "detalle_top": tabla_productos
        })

class HistorialHoyView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hoy = timezone.now().date()
        logs = HistorialAcceso.objects.filter(fecha_hora__date=hoy).order_by('-fecha_hora')
        serializer = HistorialAccesoSerializer(logs, many=True)
        
        data = []
        for item in serializer.data:
            data.append({
                "id": item['id'],
                "nombre": item['nombre_registrado'],
                "rut": item['rut_ingresado'],
                "hora": item['hora'], 
                "estado": item['estado'],
                "motivo": item['motivo']
            })
        return Response(data)

class EstadisticasAsistenciaView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        rango = request.query_params.get('rango', 'semana')
        hoy = timezone.now().date()
        
        inicio_semana_actual = hoy - timedelta(days=hoy.weekday())
        total_hoy = HistorialAcceso.objects.filter(fecha_hora__date=hoy, estado='Aprobado').count()
        total_semana_actual = HistorialAcceso.objects.filter(fecha_hora__date__gte=inicio_semana_actual, estado='Aprobado').count()
        
        total_mes_bench = HistorialAcceso.objects.filter(fecha_hora__date__gte=hoy-timedelta(days=30), estado='Aprobado').count()
        promedio = round(total_mes_bench / 30) if total_mes_bench > 0 else 0

        if rango == 'mes':
            fecha_inicio_grafico = hoy - timedelta(days=29) 
            dias_loop = 30
        else: 
            fecha_inicio_grafico = hoy - timedelta(days=6) 
            dias_loop = 7

        asistencia_dias = HistorialAcceso.objects.filter(
            fecha_hora__date__gte=fecha_inicio_grafico, 
            estado='Aprobado'
        ).annotate(dia=TruncDate('fecha_hora')).values('dia').annotate(cantidad=Count('id')).order_by('dia')

        grafico_dias_data = []
        for i in range(dias_loop):
            fecha = fecha_inicio_grafico + timedelta(days=i)
            dato = next((item for item in asistencia_dias if item['dia'] == fecha), None)
            grafico_dias_data.append({
                "dia": fecha.strftime("%d/%m"),
                "cantidad": dato['cantidad'] if dato else 0
            })

        asistencia_planes = HistorialAcceso.objects.filter(
            fecha_hora__date__gte=fecha_inicio_grafico,
            estado='Aprobado',
            usuario__suscripciones__activa=True
        ).values('usuario__suscripciones__plan__nombre').annotate(cantidad=Count('id'))

        grafico_planes_data = [
            {"plan": item['usuario__suscripciones__plan__nombre'] or "Sin Plan", "cantidad": item['cantidad']}
            for item in asistencia_planes
        ]

        top_users_qs = HistorialAcceso.objects.filter(
            fecha_hora__month=hoy.month,
            fecha_hora__year=hoy.year,
            estado='Aprobado'
        ).values('usuario', 'nombre_registrado').annotate(
            total=Count('id'), 
            ultimo=Max('fecha_hora')
        ).order_by('-total')[:5]

        top_usuarios_data = []
        for u in top_users_qs:
            plan_nombre = "Sin Plan"
            if u['usuario']:
                sub = Suscripcion.objects.filter(user_id=u['usuario'], activa=True).order_by('-fecha_inicio').first()
                if sub: plan_nombre = sub.plan.nombre
            
            top_usuarios_data.append({
                "nombre": u['nombre_registrado'],
                "plan": plan_nombre,
                "total_asistencias": u['total'],
                "ultimo_ingreso": u['ultimo']
            })

        return Response({
            "hoy": total_hoy,
            "semana": total_semana_actual,
            "promedio_diario": promedio,
            "grafico_dias": grafico_dias_data,
            "grafico_planes": grafico_planes_data,
            "top_usuarios": top_usuarios_data
        })
    
class HistorialAsistenciaCompletoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not request.user.is_staff:
            return Response({"error": "No autorizado"}, status=403)

        logs = HistorialAcceso.objects.all().order_by('-fecha_hora')
        
        data = []
        for log in logs:
            plan_nombre = "Sin Plan"
            if log.usuario:
                sub = Suscripcion.objects.filter(user=log.usuario, activa=True).order_by('-fecha_inicio').first()
                if sub:
                    plan_nombre = sub.plan.nombre

            data.append({
                "id": log.id,
                "nombre": log.nombre_registrado,
                "rut": log.rut_ingresado,
                "fecha_hora": log.fecha_hora,
                "estado": log.estado,
                "motivo": log.motivo,
                "plan": plan_nombre
            })
            
        return Response(data)
    
class ReporteAvanzadoView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.profile.role not in ['admin', 'contadora']:
            return Response({"error": "No autorizado"}, status=403)

        start_date = request.query_params.get('start')
        end_date = request.query_params.get('end')
        tipo_filtro = request.query_params.get('tipo') 

        pedidos_qs = Pedido.objects.filter(estado='PAGADO')\
            .select_related('user__profile')\
            .prefetch_related('items__producto')
        
        if start_date: pedidos_qs = pedidos_qs.filter(creado_en__date__gte=start_date)
        if end_date: pedidos_qs = pedidos_qs.filter(creado_en__date__lte=end_date)

        subs_qs = Suscripcion.objects.all().select_related('plan', 'user__profile')
        
        if start_date: subs_qs = subs_qs.filter(fecha_inicio__date__gte=start_date)
        if end_date: subs_qs = subs_qs.filter(fecha_inicio__date__lte=end_date)

        reporte = []

        if tipo_filtro in ['todos', 'productos']:
            for p in pedidos_qs:
                nombre = "Usuario Eliminado"
                if p.user:
                    if hasattr(p.user, 'profile'):
                        nombre = f"{p.user.profile.nombre} {p.user.profile.apellidos}"
                    else:
                        nombre = p.user.username

                items = p.items.all()
                nombres_productos = ", ".join([f"{item.producto.nombre} (x{item.cantidad})" for item in items])
                
                if not nombres_productos:
                    nombres_productos = "Sin productos asociados"

                reporte.append({
                    "fecha": p.creado_en.date(),
                    "tipo": "Producto",
                    "producto": nombres_productos,  
                    "concepto": f"Orden #{p.orden_compra}",
                    "cliente": nombre,
                    "ingreso": p.monto_total
                })

        if tipo_filtro in ['todos', 'planes']:
            for s in subs_qs:
                nombre = "Usuario Eliminado"
                if s.user:
                    if hasattr(s.user, 'profile'):
                        nombre = f"{s.user.profile.nombre} {s.user.profile.apellidos}"
                    else:
                        nombre = s.user.username

                reporte.append({
                    "fecha": s.fecha_inicio.date(),
                    "tipo": "Plan",
                    "producto": s.plan.nombre,
                    "concepto": "Suscripción Mensual",
                    "cliente": nombre,
                    "ingreso": int(s.plan.precio)
                })

        reporte.sort(key=lambda x: x['fecha'], reverse=True)
        
        total_ingresos = sum(item['ingreso'] for item in reporte)

        return Response({
            "movimientos": reporte,
            "total": total_ingresos
        })

class AnalisisDetalleView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        tipo = request.query_params.get('tipo') 
        item_id = request.query_params.get('id')
        
        if not item_id or tipo not in ['producto', 'plan']:
            return Response({"error": "Parámetros inválidos"}, status=400)

        historial = []
        nombre = "Desconocido"

        if tipo == 'producto':
            producto = get_object_or_404(Producto, id=item_id)
            nombre = producto.nombre
            
            qs = PedidoItem.objects.filter(
                producto=producto, 
                pedido__estado='PAGADO'
            ).annotate(
                subtotal_fila=F('cantidad') * F('precio_al_momento_compra'),
                mes=TruncMonth('pedido__creado_en')
            ).order_by().values('mes').annotate(
                cantidad=Sum('cantidad'),
                total_ingreso=Sum('subtotal_fila')
            ).order_by('mes')
            
            for q in qs:
                if q['mes']:
                    historial.append({
                        "fecha": q['mes'].strftime("%Y-%m"),
                        "cantidad": q['cantidad'],
                        "monto": q['total_ingreso']
                    })

        elif tipo == 'plan':
            plan = get_object_or_404(Plan, id=item_id)
            nombre = plan.nombre
            
            qs = Suscripcion.objects.filter(plan=plan)\
                .order_by().annotate(
                    mes=TruncMonth('fecha_inicio')
                ).values('mes').annotate(
                    cantidad=Count('id')
                ).order_by('mes')

            for q in qs:
                if q['mes']:
                    historial.append({
                        "fecha": q['mes'].strftime("%Y-%m"),
                        "cantidad": q['cantidad'],
                        "monto": q['cantidad'] * plan.precio
                    })

        return Response({
            "nombre": nombre,
            "historial": historial
        })