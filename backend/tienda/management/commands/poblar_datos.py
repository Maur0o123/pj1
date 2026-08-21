import random
import secrets
from datetime import timedelta
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.contrib.auth.models import User
from faker import Faker

# IMPORTACIONES CORRECTAS PARA TU APP 'tienda'
from tienda.models import (
    Profile, Producto, Plan, Suscripcion, Pedido, PedidoItem, 
    Gasto, HistorialAcceso, Review, Clase, Entrenador, Noticia
)

class Command(BaseCommand):
    help = 'Puebla la base de datos de "tienda" con datos masivos para la tesis'

    def handle(self, *args, **kwargs):
        fake = Faker('es_CL') # Configuración regional Chile
        self.stdout.write(self.style.WARNING('Iniciando script de población de datos...'))

        # --- 1. CONFIGURACIÓN BASE ---
        self.stdout.write('1. Creando Entrenadores, Planes y Productos...')
        self.crear_entrenadores(fake)
        planes = self.crear_planes()
        productos = self.crear_productos(fake)
        self.crear_noticias(fake)

        # --- 2. USUARIOS Y PERFILES ---
        self.stdout.write('2. Generando Usuarios y Perfiles...')
        users = []
        # Creamos 50 usuarios ficticios
        for _ in range(50): 
            rut = self.generar_rut_unico()
            
            # Generar username único
            username = fake.user_name()
            while User.objects.filter(username=username).exists():
                username = username + str(random.randint(1, 999))

            user = User.objects.create_user(
                username=username,
                email=fake.email(),
                password='password123', # Contraseña genérica para pruebas
                first_name=fake.first_name(),
                last_name=fake.last_name()
            )
            
            # Crear Perfil asociado
            # Asignamos roles: Mayoría clientes, algunos profes/admin
            rol = random.choices(['cliente', 'admin', 'contadora'], weights=[90, 5, 5], k=1)[0]
            
            Profile.objects.get_or_create(
                user=user,
                defaults={
                    'rut': rut,
                    'nombre': user.first_name,
                    'apellidos': user.last_name,
                    'numero_personal': '+569' + str(random.randint(11111111, 99999999)),
                    'role': rol
                }
            )
            users.append(user)
        
        self.stdout.write(f'   -> {len(users)} usuarios creados.')

        # --- 3. DATOS HISTÓRICOS (Últimos 12 meses) ---
        self.stdout.write('3. Generando Historia (Ventas, Gastos, Accesos, Clases)...')
        
        fecha_actual = timezone.now()
        
        # Iteramos mes a mes hacia atrás para simular la historia
        for i in range(12): 
            mes_offset = 11 - i
            fecha_base = fecha_actual - timedelta(days=mes_offset*30)
            
            # A. Suscripciones
            for _ in range(random.randint(2, 8)):
                user = random.choice(users)
                plan = random.choice(planes)
                
                # Definir si está activa (solo si es reciente)
                es_activa = True if mes_offset < 1 else False
                
                sub = Suscripcion.objects.create(
                    user=user,
                    plan=plan,
                    orden_compra=secrets.token_hex(8).upper(),
                    activa=es_activa,
                    fecha_vencimiento=fecha_base + timedelta(days=30) # Valor temporal
                )
                # Forzar fecha de inicio antigua
                Suscripcion.objects.filter(id=sub.id).update(fecha_inicio=fecha_base)

            # B. Pedidos (E-commerce)
            for _ in range(random.randint(5, 15)):
                user = random.choice(users)
                monto_total = 0
                
                # Crear pedido cabecera
                pedido = Pedido.objects.create(
                    user=user,
                    orden_compra=secrets.token_hex(10).upper(),
                    monto_total=0,
                    estado='PAGADO'
                )
                
                # Crear items del pedido
                for _ in range(random.randint(1, 4)):
                    prod = random.choice(productos)
                    cantidad = random.randint(1, 3)
                    precio = prod.precio
                    monto_total += precio * cantidad
                    
                    PedidoItem.objects.create(
                        pedido=pedido,
                        producto=prod,
                        cantidad=cantidad,
                        precio_al_momento_compra=precio
                    )
                
                # Generar fecha aleatoria dentro de ese mes
                fecha_pedido = fecha_base + timedelta(days=random.randint(1, 28))
                
                # Actualizar totales y fechas
                Pedido.objects.filter(id=pedido.id).update(monto_total=monto_total, creado_en=fecha_pedido)

            # C. Gastos Operativos
            for _ in range(random.randint(3, 10)):
                tipo = random.choice(['FIJO', 'VARIABLE', 'NOMINA'])
                monto = random.randint(20000, 1500000)
                fecha_gasto = fecha_base.date() + timedelta(days=random.randint(1, 28))
                
                Gasto.objects.create(
                    descripcion=fake.sentence(nb_words=4),
                    monto=monto,
                    tipo=tipo,
                    fecha=fecha_gasto
                )

            # D. Historial de Accesos (Torniquete/Entrada)
            for _ in range(random.randint(30, 120)):
                user = random.choice(users)
                fecha_acceso = fecha_base + timedelta(
                    days=random.randint(1, 28), 
                    hours=random.randint(6, 22), # Horario gimnasio
                    minutes=random.randint(0, 59)
                )
                
                try:
                    rut_u = user.profile.rut
                except:
                    rut_u = "11.111.111-1"

                HistorialAcceso.objects.create(
                    usuario=user,
                    rut_ingresado=rut_u,
                    estado=random.choice(['Permitido', 'Permitido', 'Permitido', 'Denegado']),
                    motivo='Ingreso regular'
                )
                # Actualizar fecha manual
                last = HistorialAcceso.objects.last()
                HistorialAcceso.objects.filter(id=last.id).update(fecha_hora=fecha_acceso)

            # E. Agendar Clases Pasadas
            for _ in range(random.randint(5, 15)):
                user = random.choice(users)
                fecha_clase = fecha_base.date() + timedelta(days=random.randint(1, 28))
                Clase.objects.create(
                    cliente=user,
                    fecha=fecha_clase,
                    hora_inicio="10:00",
                    hora_fin="11:00",
                    actividad=random.choice(['Zumba', 'Pilates', 'Crossfit']),
                    realizada=True
                )

        # --- 4. REVIEWS (Opiniones) ---
        self.stdout.write('4. Creando Reviews de productos...')
        for _ in range(40):
            prod = random.choice(productos)
            user = random.choice(users)
            Review.objects.create(
                producto=prod,
                user=user,
                rating=random.randint(3, 5), # Mayormente buenas notas
                comentario=fake.text(),
                is_visible=True
            )

        self.stdout.write(self.style.SUCCESS('¡PROCESO TERMINADO! Base de datos poblada exitosamente.'))


    # --- MÉTODOS AUXILIARES ---

    def generar_rut_unico(self):
        while True:
            numero = random.randint(7000000, 26000000)
            dv = self.calcular_dv(numero)
            rut_completo = f"{numero}-{dv}"
            if not Profile.objects.filter(rut=rut_completo).exists():
                return rut_completo

    def calcular_dv(self, numero):
        reversed_digits = map(int, reversed(str(numero)))
        factors = [2, 3, 4, 5, 6, 7]
        s = sum(d * f for d, f in zip(reversed_digits, factors * 10))
        res = (-s) % 11
        if res == 10: return 'K'
        if res == 11: return '0'
        return str(res)

    def crear_planes(self):
        planes_data = [
            {'nombre': 'Plan Mensual', 'precio': 30000, 'duracion': 1, 'tipo': 'meses'},
            {'nombre': 'Plan Trimestral', 'precio': 85000, 'duracion': 3, 'tipo': 'meses'},
            {'nombre': 'Plan Anual', 'precio': 300000, 'duracion': 12, 'tipo': 'meses'},
            {'nombre': 'Pase Diario', 'precio': 5000, 'duracion': 1440, 'tipo': 'minutos'},
        ]
        objs = []
        for p in planes_data:
            obj, _ = Plan.objects.get_or_create(
                nombre=p['nombre'],
                defaults={
                    'precio': p['precio'],
                    'duracion_meses': p['duracion'],
                    'tipo_duracion': p['tipo']
                }
            )
            objs.append(obj)
        return objs

    def crear_productos(self, fake):
        categorias = [x[0] for x in Producto.CATEGORIAS]
        productos = []
        # Crear 40 productos
        for _ in range(40):
            cat = random.choice(categorias)
            nombre_prod = f"{cat} {fake.word().capitalize()}"
            
            p = Producto.objects.create(
                nombre=nombre_prod,
                descripcion=fake.paragraph(),
                precio=random.randint(5000, 80000),
                stock=random.randint(5, 100),
                categoria=cat,
                activo=True
            )
            productos.append(p)
        return productos

    def crear_entrenadores(self, fake):
        if Entrenador.objects.count() < 3:
            for _ in range(5):
                Entrenador.objects.create(
                    nombre=fake.name(),
                    especialidad=random.choice(['Crossfit', 'Musculación', 'Yoga', 'Funcional', 'Rehabilitación']),
                    descripcion=fake.text(),
                    telefono='+569' + str(random.randint(11111111, 99999999))
                )

    def crear_noticias(self, fake):
        if Noticia.objects.count() < 3:
            for _ in range(5):
                Noticia.objects.create(
                    titulo=fake.sentence(),
                    contenido=fake.text(),
                    etiqueta=random.choice(['Aviso', 'Evento', 'Promo'])
                )