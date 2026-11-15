# Seguridad

Cómo reportar un problema de seguridad o de privacidad en afinidad, y qué cubre esta política.

## Reportar un problema

Usá el formulario privado de GitHub:
`https://github.com/malenitaa/afinidad/security/advisories/new`. No abras un issue público.

Incluí qué pasa, cómo reproducirlo y qué dato queda expuesto. Te contestamos dentro de una
semana. Cuando sale el arreglo, el advisory se publica con crédito para quien lo reportó.

**Versiones con soporte:** antes de 1.0, solo la última.

## Qué garantiza

Todavía nada verificado: la tabla se llena a medida que pasan los tests de privacidad.

| Garantía | Dónde | Test |
| -------- | ----- | ---- |
| —        | —     | —    |

## Qué no hace nunca

- **Subir tu export.** Se lee en el navegador.
- **Guardar tu historial,** ni en las etapas sin cuentas ni en la de encontrar gente afín.
- **Mandar puntajes al servidor.** El servidor recibe títulos o ids para buscar metadata.
- **Poner tu historial en el link para compartir.** El link lleva el resultado.
- **Mandar títulos, usuarios o puntajes al monitoreo de errores.**

## Alcance

Cuenta como vulnerabilidad:

- **Historial que sale del navegador** fuera de los títulos o ids que hacen falta.
- **Datos de una persona que quedan guardados** en el servidor, en logs o en caché.
- **Un link compartido que deja reconstruir el historial.**
- **Acceso a perfiles guardados de otra persona** (etapa 3).
- **Inyección desde un archivo o una página leída** (CSV de un export, código de perfil, respuesta de TMDB)
  que ejecuta código en la página.

Queda fuera, porque se ve por diseño: el resultado que alguien elige compartir y lo que
lleva un código de perfil, que la pantalla muestra antes de compartirlo.
