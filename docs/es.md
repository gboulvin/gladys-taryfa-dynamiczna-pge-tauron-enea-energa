# Taryfa dynamiczna

Tarifas dinámicas de electricidad, obligatorias en Polonia desde 2024 (PGE, Tauron, Enea, Energa). La integración lee el precio del mercado diario (PSE, tramos de 15 minutos, publicado para el día siguiente a primera hora de la tarde) y lo convierte en el precio que pagas, con periodos baratos y caros para tus automatizaciones.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Taryfa dynamiczna** y pulsa **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

El servicio está en la nube (API abierta de PSE, sin cuenta ni clave) y pensado para Polonia.

## Configuración

- **Margen de la comercializadora (PLN/kWh, sin IVA)**: se suma al precio de mercado antes del IVA.
- **IVA (%)**: 23 % para hogares.
- **Horas baratas / caras al día**: cuántas de las horas más baratas / más caras del día marcan un periodo barato / caro.
- **Intervalo de actualización (s)**: mínimo un minuto.

El botón **Probar la conexión con PSE** lee los precios ahora y muestra el actual.

## Uso

En la pestaña Descubrimiento aparece el dispositivo **Dynamic tariff (Poland)**. Créalo para obtener: precio actual, precio siguiente, precio mínimo, máximo y medio del día (en PLN/kWh) y los estados binarios **Cheap period** y **Expensive period**. Los precios son el precio de mercado más tu margen, con IVA.

El precio de mercado es el del mercado diario de PSE (RCE), que sigue al mercado TGE en el que se basan las tarifas dinámicas; la fórmula exacta de tu comercializadora puede diferir, de ahí el ajuste de margen.

## Escenas y paneles

**Disparadores**

- _Nivel de precio cambiado_: el precio pasó al nivel barato, normal o caro (filtro por el nuevo nivel; variables: nivel, nivel anterior, precio).
- _Precios de mañana publicados_: variables fecha, precio más bajo, más alto y medio.

**Acciones**

- _Actualizar los precios_: devuelve el precio y el nivel actuales.
- _Buscar el periodo más barato_: para una duración en horas, devuelve inicio, fin, precio medio y minutos hasta el inicio.

**Widget** _Tarifa dinámica_: precio actual y siguiente en directo, curva de hoy y mañana, nivel, rango del día, 3 horas más baratas y un botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/issues).
