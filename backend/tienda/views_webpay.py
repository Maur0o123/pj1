import json
import requests
import time
import re

from django.conf import settings
from django.http import HttpResponseRedirect, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated

from django.contrib.auth.models import User
from .models import Plan, Suscripcion, Carrito, Pedido, PedidoItem
from django.db import transaction


TBK_API_KEY_ID = "597055555532"
TBK_API_KEY_SECRET = "579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C"
TBK_URL_CREATE = "https://webpay3gint.transbank.cl/rswebpaytransaction/api/webpay/v1.2/transactions"


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def webpay_create(request):
    try:
        data = request.data
        amount = int(data.get('amount', 1000))
        buy_order = data.get('buy_order')

        if not buy_order:
            return JsonResponse({"error": "buy_order es requerida"}, status=400)

        session_id = data.get('session_id', f"SES-{int(time.time())}")
        return_url = settings.WEBPAY_RETURN_URL

        headers = {
            "Tbk-Api-Key-Id": TBK_API_KEY_ID,
            "Tbk-Api-Key-Secret": TBK_API_KEY_SECRET,
            "Content-Type": "application/json",
        }

        payload = {
            "buy_order": buy_order,
            "session_id": session_id,
            "amount": amount,
            "return_url": return_url,
        }

        response = requests.post(TBK_URL_CREATE, headers=headers, json=payload)
        resp_data = response.json()

        if response.status_code == 200 and "token" in resp_data:
            return JsonResponse({
                "url": resp_data["url"],
                "token": resp_data["token"],
                "buy_order": buy_order
            })
        else:
            return JsonResponse({"error": "Error creando transacción", "details": resp_data}, status=400)

    except Exception as e:
        return JsonResponse({"error": str(e)}, status=500)


@csrf_exempt
@transaction.atomic
def webpay_return(request):
    print("--- INICIO RETORNO WEBPAY ---")

    token = request.POST.get("token_ws") or request.GET.get("token_ws")
    tbk_token = request.POST.get("TBK_TOKEN") or request.GET.get("TBK_TOKEN")

    if tbk_token and not token:
        return HttpResponseRedirect(f"{settings.WEBPAY_FINAL_URL}?status=aborted")

    if not token:
        return JsonResponse({"error": "Token no recibido"}, status=400)

    url_commit = f"{TBK_URL_CREATE}/{token}"
    headers = {
        "Tbk-Api-Key-Id": TBK_API_KEY_ID,
        "Tbk-Api-Key-Secret": TBK_API_KEY_SECRET,
        "Content-Type": "application/json",
    }

    try:
        response = requests.put(url_commit, headers=headers)
        result = response.json()
    except Exception:
        return HttpResponseRedirect(f"{settings.WEBPAY_FINAL_URL}?status=error_network")

    status = "failed"
    buy_order = result.get('buy_order', '')
    amount = result.get('amount', 0)

    if response.status_code == 200 and result.get("response_code") == 0:
        status = "success"

        try:
            if buy_order.startswith("P"):
                if not Suscripcion.objects.filter(orden_compra=buy_order).exists():
                    match = re.search(r'P(\d+)U(\d+)T(\d+)', buy_order)
                    if match:
                        plan_id = match.group(1)
                        user_id = match.group(2)
                        user = User.objects.get(id=user_id)
                        plan = Plan.objects.get(id=plan_id)
                        Suscripcion.objects.create(user=user, plan=plan, orden_compra=buy_order)

            elif buy_order.startswith("C"):
                if not Pedido.objects.filter(orden_compra=buy_order).exists():
                    match = re.search(r'C(\d+)T(\d+)', buy_order)

                    if match:
                        user_id = match.group(1)
                        user = User.objects.get(id=user_id)

                        carrito = Carrito.objects.get(user=user)
                        items_carrito = carrito.items.all()

                        nuevo_pedido = Pedido.objects.create(
                            user=user,
                            orden_compra=buy_order,
                            monto_total=amount,
                            estado='PAGADO'
                        )

                        for item in items_carrito:
                            precio_base = item.producto.precio
                            descuento_pct = getattr(item.producto, 'porcentaje_descuento', 0) or 0

                            if descuento_pct > 0:
                                precio_final = int(precio_base - ((precio_base * descuento_pct) / 100))
                            else:
                                precio_final = precio_base

                            PedidoItem.objects.create(
                                pedido=nuevo_pedido,
                                producto=item.producto,
                                cantidad=item.cantidad,
                                precio_al_momento_compra=precio_final,
                                descuento_aplicado=descuento_pct
                            )

                            prod = item.producto
                            if prod.stock < item.cantidad:
                                raise Exception(f"Stock insuficiente para {prod.nombre}")

                            prod.stock -= item.cantidad
                            prod.save()

                        items_carrito.delete()

        except Exception as e:
            print(f"ERROR EN ORDEN {buy_order}: {str(e)}")
            status = "failed_post_payment"

    frontend_url = f"{settings.WEBPAY_FINAL_URL}?status={status}&amount={amount}&buy_order={buy_order}"
    return HttpResponseRedirect(frontend_url)
