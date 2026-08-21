from django.urls import path, include
from rest_framework.routers import DefaultRouter

from rest_framework_simplejwt.views import TokenRefreshView
from .views import MyTokenObtainPairView

from .views import (
    ProductoViewSet, UserAdminViewSet, RegisterView, ProfileView, PlanViewSet, MiPlanView,
    obtener_carrito, agregar_al_carrito, actualizar_item_carrito, eliminar_item_carrito,
    vaciar_carrito,
    HistorialPedidosView,
    HistorialPlanesView, 
    descargar_boleta,
    product_reviews,
    moderate_review_detail,
    NoticiaViewSet,
    NotificacionViewSet,
    descargar_boleta_plan,
    ClaseViewSet,
    check_can_review,
    verificar_acceso,
    EntrenadorViewSet,
    DashboardContadoraView,
    GastoViewSet,
    ReporteMensualView,
    InventarioValoradoView,
    HistorialHoyView,
    EstadisticasAsistenciaView,
    HistorialAsistenciaCompletoView,
    ReporteAvanzadoView,
    AnalisisDetalleView
)
from .views_webpay import webpay_create, webpay_return 

router = DefaultRouter()

router.register(r'productos', ProductoViewSet, basename='producto')
router.register(r'usuarios', UserAdminViewSet)
router.register(r'planes', PlanViewSet)
router.register(r'noticias', NoticiaViewSet)
router.register(r'notificaciones', NotificacionViewSet, basename='notificacion')
router.register(r'clases', ClaseViewSet, basename='clase')
router.register(r'entrenadores', EntrenadorViewSet)
router.register(r'gastos', GastoViewSet)

urlpatterns = [
    path('token/', MyTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('register/', RegisterView.as_view(), name='register'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('mi-plan/', MiPlanView.as_view(), name='mi_plan'),
    path('historial-planes/', HistorialPlanesView.as_view(), name='historial_planes'),
    path('historial-pedidos/', HistorialPedidosView.as_view(), name='historial_pedidos'),
    path('pedido/<int:pedido_id>/boleta/', descargar_boleta, name='descargar_boleta'),
    path('suscripcion/<int:suscripcion_id>/boleta/', descargar_boleta_plan, name='descargar_boleta_plan'),
    path('webpay/create/', webpay_create, name='webpay_create'),
    path('webpay/return/', webpay_return, name='webpay_return'),
    path('carrito/', obtener_carrito, name='obtener_carrito'),
    path('carrito/agregar/', agregar_al_carrito, name='agregar_al_carrito'),
    path('carrito/item/<int:item_id>/actualizar/', actualizar_item_carrito, name='actualizar_item_carrito'),
    path('carrito/item/<int:item_id>/eliminar/', eliminar_item_carrito, name='eliminar_item_carrito'),
    path('carrito/vaciar/', vaciar_carrito, name='vaciar_carrito'),
    path('productos/<int:producto_id>/reviews/', product_reviews, name='product-reviews'),
    path('productos/<int:producto_id>/can_review/', check_can_review, name='check-can-review'),
    path('reviews/<int:review_id>/moderate/', moderate_review_detail, name='moderate-review-detail'),
    path('control-acceso/', verificar_acceso, name='verificar_acceso'),
    path('control-acceso/historial-hoy/', HistorialHoyView.as_view(), name='historial_hoy'),
    path('control-acceso/estadisticas/', EstadisticasAsistenciaView.as_view(), name='estadisticas_asistencia'),
    path('dashboard-contadora/', DashboardContadoraView.as_view(), name='dashboard_contadora'),
    path('reporte-mensual/', ReporteMensualView.as_view(), name='reporte_mensual'),
    path('analisis-detalle/', AnalisisDetalleView.as_view(), name='analisis_detalle'),
    path('inventario-valorado/', InventarioValoradoView.as_view(), name='inventario_valorado'),
    path('control-acceso/historial/', HistorialAsistenciaCompletoView.as_view(), name='historial-acceso-completo'),
    path('contadora/reportes-avanzados/', ReporteAvanzadoView.as_view(), name='reportes_avanzados'),

    path('', include(router.urls)),
]