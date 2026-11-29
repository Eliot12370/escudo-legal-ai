export interface SampleDocument {
  id: string;
  label: string;
  category: string;
  text: string;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: 'gym-contract',
    label: 'Contrato de Gimnasio',
    category: 'Membresía',
    text: `CONTRATO DE MEMBRESÍA ANUAL - FITPLUS CLUB S.A.

1. OBJETO Y CUOTA: El Cliente contrata el Plan Black por una tarifa promocional de $39.00 USD mensuales durante los primeros 3 meses. A partir del mes 4, la tarifa se ajustará automáticamente a la tarifa estándar vigente ($69.00 USD) más un cargo anual obligatorio de mantenimiento de instalaciones de $85.00 USD que se debitará sin aviso previo cada 1 de noviembre.

2. PERMANENCIA Y CANCELACIÓN: El presente contrato tiene un plazo forzoso de 12 meses con renovación automática por periodos iguales de 12 meses. Para cancelar, el Cliente deberá acudir presencialmente a la sucursal matriz entre el día 1 y el día 5 del mes anterior al vencimiento, presentar carta notariada y abonar una tasa administrativa de desvinculación de $45.00 USD. No se aceptan cancelaciones por correo, teléfono ni vía digital. En caso de cancelación anticipada dentro de los primeros 12 meses, el Cliente deberá pagar el 100% de las mensualidades restantes.

3. MORA Y PENALIDADES: El retraso de más de 2 días calendario en el débito automático generará un recargo inmediato por gestión de cobranza de $25.00 USD por cada intento fallido, además de un interés moratorio del 8% mensual acumulable.

4. EXONERACIÓN DE RESPONSABILIDAD: El Club no se hace responsable bajo ninguna circunstancia por robos en casilleros, fallas de maquinaria o lesiones sufridas dentro de las instalaciones, incluso por negligencia del personal.`,
  },
  {
    id: 'bank-terms',
    label: 'Términos Bancarios',
    category: 'Tarjeta de Crédito',
    text: `ANEXO DE CONDICIONES - TARJETA DE CRÉDITO ORO EXPRESS

1. COSTO DE MEMBRESÍA Y SEGUROS: La tarjeta no tiene costo de membresía el primer año siempre que el titular realice consumos mínimos de $450.00 mensuales. De lo contrario, se cargará una comisión de administración de $120.00 al cierre del ciclo. Adicionalmente, con la activación de la tarjeta queda suscrito automáticamente al "Seguro de Protección Total Plus" ($14.90 mensuales) y al servicio de "Alertas SMS Premium" ($4.50 mensuales).

2. TASA DE INTERÉS Y PAGO MÍNIMO: Tasa Efectiva Anual (TEA) para compras: 49.5%. Tasa para disposición de efectivo: 89.9% con comisión mínima de $18.00 por retiro. Si el usuario abona únicamente el pago mínimo, el saldo restante generará intereses diarios capitalizables desde la fecha original de compra y no desde la fecha de corte.

3. MODIFICACIÓN UNILATERAL: El Banco se reserva el derecho de modificar las tasas, comisiones y beneficios en cualquier momento mediante publicación en su sitio web, entendiéndose aceptadas las nuevas condiciones si el titular realiza cualquier consumo posterior o no cancela el saldo total dentro de los 5 días hábiles siguientes.`,
  },
  {
    id: 'medical-bill',
    label: 'Factura Médica',
    category: 'Atención de Urgencias',
    text: `CLÍNICA SAN LUCAS - ESTADO DE CUENTA DETALLADO (URGENCIA AMBULATORIA)
Paciente: Atención por esguince de tobillo (Estancia: 2 horas 15 minutos)

DETALLE DE CARGOS:
- Derecho a sala de urgencias nivel IV (alta complejidad): $480.00
- Consulta médica de emergencia (15 min): $210.00
- Radiografía simple de tobillo (2 proyecciones): $165.00
- Interpretación radiológica especializada (cargo separado): $135.00
- Kit de insumos descartables básicos (gasas, vendaje elástico, 1 par de guantes): $148.00
- Analgésico oral estándar (Ibuprofeno 600mg, 2 tabletas): $42.00
- Cargo por manejo administrativo de expediente y facturación: $95.00
- Recargo por horario nocturno (aplicado a las 18:10 hrs): $110.00
SUBTOTAL: $1,385.00

NOTA AL PIE: Los montos no incluyen deducibles de aseguradora. Todo reclamo sobre la factura debe presentarse por escrito dentro de las 48 horas posteriores al alta; pasado ese plazo, la cuenta se considera aceptada de forma irrevocable y sujeta a derivación a agencia externa de cobros con recargo adicional del 25%.`,
  },
];
