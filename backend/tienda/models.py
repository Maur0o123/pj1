from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
from dateutil.relativedelta import relativedelta
from datetime import timedelta

class Profile(models.Model):
    ROLE_CHOICES = (('cliente', 'Cliente'), ('admin', 'Administrador'), ('contadora', 'Contadora'))
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    nombre = models.CharField(max_length=50, null=True, blank=True)
    apellidos = models.CharField(max_length=50, null=True, blank=True)
    rut = models.CharField(max_length=12, unique=True)
    numero_personal = models.CharField(max_length=15, blank=True)
    numero_emergencia = models.CharField(max_length=15, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='cliente')
    def __str__(self): return self.user.username

class Producto(models.Model):
    CATEGORIAS = (
        ('Agarres para Gimnasio', 'Agarres para Gimnasio'), ('Almohadillas para Barras', 'Almohadillas para Barras'),
        ('Barras', 'Barras'), ('Barras Push Up', 'Barras Push Up'), ('Barras para Dominadas', 'Barras para Dominadas'),
        ('Chalecos de Peso', 'Chalecos de Peso'), ('Correas para Levantamiento', 'Correas para Levantamiento'),
        ('Discos', 'Discos'), ('Hand Grips', 'Hand Grips'), ('Kits de Barras y Discos', 'Kits de Barras y Discos'),
        ('Mancuernas', 'Mancuernas'), ('Otros', 'Otros'), ('Pesas Rusas', 'Pesas Rusas'),
        ('Porta Pesas y Barras', 'Porta Pesas y Barras'), ('Tobilleras y Muñequeras', 'Tobilleras y Muñequeras'),
        ('Topes para Barras y Mancuernas', 'Topes para Barras y Mancuernas'), ('Suplementos', 'Suplementos'),
    )
    nombre = models.CharField(max_length=100)
    descripcion = models.TextField(blank=True)
    precio = models.IntegerField()
    stock = models.IntegerField(default=0)
    porcentaje_descuento = models.PositiveIntegerField(default=0)
    categoria = models.CharField(max_length=50, choices=CATEGORIAS, default='Otros')
    imagen = models.ImageField(upload_to='productos/', null=True, blank=True)
    activo = models.BooleanField(default=True)
    eliminado = models.BooleanField(default=False) 
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)
    def __str__(self): return self.nombre

class ProductoImagen(models.Model):
    producto = models.ForeignKey(Producto, on_delete=models.CASCADE, related_name='imagenes')
    imagen = models.ImageField(upload_to='productos/galeria/')
    def __str__(self): return f"Imagen de {self.producto.nombre}"

class Plan(models.Model):
    TIPO_DURACION = (
        ('meses', 'Meses'),
        ('minutos', 'Minutos'),
    )

    nombre = models.CharField(max_length=50)
    precio = models.DecimalField(max_digits=10, decimal_places=0)
    duracion_meses = models.PositiveIntegerField(default=1, verbose_name="Duración (Cantidad)")
    tipo_duracion = models.CharField(max_length=10, choices=TIPO_DURACION, default='meses')
    descripcion = models.TextField(blank=True)
    creado_en = models.DateTimeField(auto_now_add=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.nombre} - ${self.precio} ({self.duracion_meses} {self.tipo_duracion})"

class Suscripcion(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="suscripciones")
    plan = models.ForeignKey(Plan, on_delete=models.CASCADE)
    fecha_inicio = models.DateTimeField(auto_now_add=True)
    fecha_vencimiento = models.DateTimeField()
    activa = models.BooleanField(default=True)
    orden_compra = models.CharField(max_length=100, unique=True, null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} - {self.plan.nombre}"

    def save(self, *args, **kwargs):
        if not self.pk:
            Suscripcion.objects.filter(user=self.user, activa=True).update(activa=False)
            if self.plan.tipo_duracion == 'minutos':
                self.fecha_vencimiento = timezone.now() + timedelta(minutes=self.plan.duracion_meses)
            else:
                self.fecha_vencimiento = timezone.now() + relativedelta(months=self.plan.duracion_meses)
        super().save(*args, **kwargs)

class Carrito(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='carrito')
    creado_en = models.DateTimeField(default=timezone.now)

class CarritoItem(models.Model):
    carrito = models.ForeignKey(Carrito, on_delete=models.CASCADE, related_name='items')
    producto = models.ForeignKey(Producto, on_delete=models.CASCADE)
    cantidad = models.PositiveIntegerField(default=1)
    @property
    def subtotal(self):
        precio_unitario = self.producto.precio
        if self.producto.porcentaje_descuento > 0:
            descuento = (precio_unitario * self.producto.porcentaje_descuento) / 100
            precio_unitario = int(precio_unitario - descuento)
        return precio_unitario * self.cantidad

class Pedido(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="pedidos")
    orden_compra = models.CharField(max_length=100, unique=True)
    monto_total = models.IntegerField()
    creado_en = models.DateTimeField(auto_now_add=True)
    ESTADO_CHOICES = (('PAGADO', 'Pagado'), ('PENDIENTE', 'Pendiente'), ('FALLIDO', 'Fallido'))
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='PAGADO')

class PedidoItem(models.Model):
    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name="items")
    producto = models.ForeignKey(Producto, on_delete=models.PROTECT)
    cantidad = models.PositiveIntegerField(default=1)
    precio_al_momento_compra = models.IntegerField()
    descuento_aplicado = models.PositiveIntegerField(default=0)

class Review(models.Model):
    producto = models.ForeignKey(Producto, on_delete=models.CASCADE, related_name="reviews")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField(default=5)
    comentario = models.TextField(blank=True, null=True)
    is_visible = models.BooleanField(default=True)
    creado_en = models.DateTimeField(auto_now_add=True)

class Noticia(models.Model):
    TAGS = (('Aviso', 'Aviso 📢'), ('Evento', 'Evento 🎉'), ('Promo', 'Promo 🏷️'), ('Fitness', 'Tip Fitness 💪'))
    titulo = models.CharField(max_length=200)
    contenido = models.TextField()
    imagen = models.ImageField(upload_to='noticias/', null=True, blank=True)
    etiqueta = models.CharField(max_length=20, choices=TAGS, default='Aviso')
    creado_en = models.DateTimeField(auto_now_add=True)

class Notificacion(models.Model):
    TIPO_CHOICES = (('info', 'Información'), ('alerta', 'Alerta'), ('exito', 'Aviso'))
    titulo = models.CharField(max_length=100)
    mensaje = models.TextField()
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, default='info')
    creado_en = models.DateTimeField(auto_now_add=True)
    leido_por = models.ManyToManyField(User, related_name='notificaciones_leidas', blank=True)
    usuario_destino = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)

class Clase(models.Model):
    cliente = models.ForeignKey(User, on_delete=models.CASCADE, related_name="clases")
    fecha = models.DateField()
    hora_inicio = models.TimeField()
    hora_fin = models.TimeField()
    actividad = models.CharField(max_length=100, default="Entrenamiento Personalizado")
    realizada = models.BooleanField(default=False)

class Entrenador(models.Model):
    nombre = models.CharField(max_length=100)
    especialidad = models.CharField(max_length=150)
    descripcion = models.TextField(blank=True, null=True)
    foto = models.ImageField(upload_to='entrenadores/', null=True, blank=True)
    telefono = models.CharField(max_length=20, blank=True, null=True)
    instagram = models.CharField(max_length=100, blank=True, null=True)
    tiktok = models.CharField(max_length=100, blank=True, null=True)
    creado_en = models.DateTimeField(auto_now_add=True)

class Gasto(models.Model):
    TIPO_CHOICES = (('FIJO', 'Costo Fijo (Luz, Agua, Arriendo)'), ('VARIABLE', 'Costo Variable (Reparaciones, Insumos)'), ('NOMINA', 'Sueldos / Honorarios'))
    descripcion = models.CharField(max_length=200)
    monto = models.PositiveIntegerField()
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES, default='VARIABLE')
    fecha = models.DateField(default=timezone.now)
    comprobante = models.FileField(upload_to='gastos/comprobantes/', null=True, blank=True)
    registrado_por = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    creado_en = models.DateTimeField(auto_now_add=True)
    def __str__(self): return f"{self.descripcion} - ${self.monto}"

class HistorialAcceso(models.Model):
    usuario = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    rut_ingresado = models.CharField(max_length=12)
    nombre_registrado = models.CharField(max_length=100, blank=True, null=True)
    fecha_hora = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(max_length=20)
    motivo = models.CharField(max_length=100)
    def __str__(self): return f"{self.rut_ingresado} - {self.estado}"