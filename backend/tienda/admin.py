from django.contrib import admin
from .models import (
    Profile, Producto, Plan, Suscripcion, 
    Carrito, CarritoItem, Pedido, PedidoItem,
    Review, Noticia, Notificacion, 
    ProductoImagen, Entrenador, Clase, HistorialAcceso, Gasto
)

class ProductoImagenInline(admin.TabularInline):
    model = ProductoImagen
    extra = 1

class ProductoAdmin(admin.ModelAdmin):
    inlines = [ProductoImagenInline]

admin.site.register(Profile)
admin.site.register(Producto, ProductoAdmin)
admin.site.register(Plan)
admin.site.register(Suscripcion)
admin.site.register(Carrito)
admin.site.register(CarritoItem)
admin.site.register(Pedido)
admin.site.register(PedidoItem)
admin.site.register(Review)
admin.site.register(Noticia)
admin.site.register(Notificacion)
admin.site.register(Entrenador)
admin.site.register(Clase)
admin.site.register(HistorialAcceso)
admin.site.register(Gasto)