# ADR-0006 · Solo exports: afinidad no lee Letterboxd

**Fecha:** 15/11/2026 · **Estado:** aceptado · **Autora:** malenitaa

## Contexto

Los términos de uso de Letterboxd actualizados en octubre de 2026 prohíben usar "any robot,
spider, scraper" sin autorización (cláusula 6.11) y la API se usa solo con una aplicación
aprobada. Toolboxd, que leía historiales por nombre de usuario con esa API, anunció que cierra
el 20 de noviembre de 2026 porque los términos nuevos lo vuelven inviable.

La spec original tenía una vía rápida: leer el perfil público de Letterboxd por nombre de
usuario (RSS y páginas públicas). Los términos también dicen que cada persona puede exportar su
propio contenido (6.8, "your own Posted Content").

## Decisión

**afinidad solo usa lo que cada persona trae: su export de Letterboxd o de IMDb. No lee
Letterboxd ni por scraping ni por su API. Para juntar a un grupo, cada persona arma en su
navegador un código de perfil y lo comparte.**

- Se retiran los criterios del perfil público y el adaptador `letterboxd-publico` que
  nombraban los ADR 0001, 0002 y 0003. El servidor sigue haciendo falta para el catálogo
  (la clave de TMDB no va al navegador).
- El código de perfil lleva lo que la persona elige: solo su watchlist, que alcanza para
  elegir en grupo, o su historial con puntajes, que hace falta para comparar a distancia. La
  pantalla muestra qué lleva antes de compartirlo. No pasa por el servidor: quien lo recibe lo
  abre en su navegador.

## Alternativas consideradas

| Alternativa                                | Por qué no                                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Leer el perfil público (RSS y páginas)     | Contra la cláusula 6.11; puede cortarse en cualquier momento o traer un reclamo                 |
| Pedir acceso a la API                      | Con los términos nuevos, lo más probable es un no; y el producto quedaría atado a esa respuesta |
| Sala temporal en el servidor para el grupo | Guarda historiales aunque sea un rato, contra el principio de no guardar nada                   |

## Consecuencias

- Más fricción: cada persona del grupo tiene que exportar. La primera pantalla explica cómo,
  en dos pasos.
- Nadie puede comparar a otra persona sin que esa persona haya traído su export o su código.
- Quien recibe un código con historial ve todos los puntajes de quien lo mandó. Es la misma
  información que un perfil público de Letterboxd, pero acá la comparte la persona a quien
  ella elige.
- Find Similar Users arranca sin población: solo perfiles con consentimiento.
- Queda por revisar la cláusula 6.4 (no recrear funciones de las cuentas pagas) y la 6.9 (no
  operar un negocio que compita).

## Cómo se verifica

`grep -rn "letterboxd.com" src/` solo encuentra links para que la persona exporte, nunca
pedidos de red.
