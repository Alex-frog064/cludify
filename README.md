<div align="center">

<h1>Qualify</h1>

<p><strong>Plataforma móvil para conectar familias con cuidadores de personas mayores</strong></p>

<p>
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 58">
  <img src="https://img.shields.io/badge/React%20Native-Cliente%20m%C3%B3vil-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native">
  <img src="https://img.shields.io/badge/TypeScript-Tipado%20est%C3%A1tico-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
</p>

<p>
  <img src="https://img.shields.io/badge/Android-Soportado-3DDC84?style=flat-square&logo=android&logoColor=white" alt="Android">
  <img src="https://img.shields.io/badge/iOS-Soportado-000000?style=flat-square&logo=apple&logoColor=white" alt="iOS">
  <img src="https://img.shields.io/badge/Web-Soportado-0F766E?style=flat-square&logo=googlechrome&logoColor=white" alt="Web">
  <img src="https://img.shields.io/badge/Arquitectura-MVC-2E7D32?style=flat-square&logo=diagramsdotnet&logoColor=white" alt="MVC">
  <img src="https://img.shields.io/badge/Licencia-MIT-1F6FEB?style=flat-square&logo=opensourceinitiative&logoColor=white" alt="MIT">
</p>

<p>
  <a href="https://github.com/Alex-frog064/cludify.git"><img src="https://img.shields.io/badge/Repositorio-App%20m%C3%B3vil-181717?style=for-the-badge&logo=github&logoColor=white" alt="Repositorio de la app móvil"></a>
  <a href="https://github.com/AdrianXD20/qualify.git"><img src="https://img.shields.io/badge/Repositorio-Backend%20API-181717?style=for-the-badge&logo=github&logoColor=white" alt="Repositorio del backend"></a>
  <a href="https://expo.dev/accounts/frenksxr/projects/qualify/builds/040017f7-22ce-47a6-86fd-452567c42fcb"><img src="https://img.shields.io/badge/Build-EAS-4630EB?style=for-the-badge&logo=expo&logoColor=white" alt="Build en EAS"></a>
</p>

</div>

---

**Qualify** es una aplicación móvil multiplataforma, desarrollada con Expo, React Native y TypeScript, que conecta a familias con cuidadores de personas mayores. Permite explorar perfiles y zonas de servicio, gestionar solicitudes de cuidado, mantener la información de perfil y comunicarse con el cuidador dentro de un flujo integrado.

Este repositorio contiene el **cliente móvil**. El backend (API REST) vive en un repositorio independiente; ambos se describen en la sección [Repositorios del proyecto](#repositorios-del-proyecto).

---

## Tabla de contenidos

1. [Visión general](#visión-general)
2. [Problema que resuelve](#problema-que-resuelve)
3. [Público objetivo](#público-objetivo)
4. [Funcionalidades clave](#funcionalidades-clave)
5. [Repositorios del proyecto](#repositorios-del-proyecto)
6. [Stack tecnológico](#stack-tecnológico)
7. [Arquitectura](#arquitectura)
8. [Estructura de carpetas](#estructura-de-carpetas)
9. [Instalación y ejecución local](#instalación-y-ejecución-local)
10. [Configuración](#configuración)
11. [Comunicación con el backend (API y networking)](#comunicación-con-el-backend-api-y-networking)
12. [Almacenamiento y datos](#almacenamiento-y-datos)
13. [Permisos](#permisos)
14. [Seguridad](#seguridad)
15. [Testing](#testing)
16. [Estado de implementación](#estado-de-implementación)
17. [Versionado y liberación](#versionado-y-liberación)
18. [Distribución](#distribución)
19. [Hoja de ruta pendiente](#hoja-de-ruta-pendiente)
20. [Licencia](#licencia)
21. [Contribuir](#contribuir)
22. [Colaboradores](#colaboradores)

---

## Visión general

Qualify ofrece una experiencia centrada en tres ejes: **atención**, **ubicación** y **coordinación de servicios de cuidado**. La interfaz se construye una sola vez y se ejecuta en Android, iOS y web a partir de una única base de código.

El contenido actual incluye **datos de demostración**. El archivo `src/data/caregivers.ts` actúa como fuente local de cuidadores mientras no exista una integración completa con la base de datos remota.

## Problema que resuelve

Las familias suelen necesitar localizar cuidadores confiables, comparar su información profesional y coordinar los servicios sin disponer de una herramienta centralizada. Por su parte, los cuidadores necesitan administrar su disponibilidad, su perfil profesional y su relación con los clientes.

Qualify aborda ambas necesidades con una sola aplicación que reúne:

- Registro e inicio de sesión por rol.
- Perfiles de familiares y de cuidadores.
- Datos profesionales y disponibilidad.
- Ubicación, zonas de servicio y mapas.
- Solicitudes y consultas de cuidado.
- Gestión de perfil y comunicación.
- Persistencia local y consumo de servicios remotos.

## Público objetivo

| Rol | Necesidad principal |
| --- | --- |
| **Familiar** | Encontrar, comparar y contactar cuidadores para una persona mayor; registrar solicitudes de cuidado. |
| **Cuidador** | Publicar su perfil profesional, definir disponibilidad y zona de servicio, y gestionar la relación con las familias. |
| **Desarrolladores y revisores** | Entender, ejecutar y extender un cliente Expo/React Native con arquitectura MVC. |

## Funcionalidades clave

**Implementadas en el cliente**

- Registro e inicio de sesión con interfaces diferenciadas para familiares y cuidadores.
- Exploración de cuidadores y visualización de perfiles.
- Solicitudes y consultas de cuidado.
- Espacios de trabajo para cada rol.
- Ubicación del dispositivo y mapas con OpenStreetMap y Leaflet.
- Captura y selección de imágenes mediante cámara y galería.
- Consumo del backend por HTTP/HTTPS con JSON y Bearer Token.
- Persistencia local de preferencias y datos livianos con AsyncStorage.

**Provistas por el backend** (ver [repositorio de la API](https://github.com/AdrianXD20/qualify.git))

- Usuarios con roles de familiar y cuidador.
- Autenticación con JWT y contraseñas protegidas con bcrypt.
- Registro de abuelos y medicamentos.
- Servicios de cuidado, pagos y comisiones.
- Disponibilidad de cuidadores.
- Ubicación en tiempo real y geocercas.
- Verificación manual de identidad mediante INE y selfie.
- Eventos en tiempo real mediante WebSockets (Socket.IO).

## Repositorios del proyecto

Qualify se divide en dos repositorios con responsabilidades separadas:

| Componente | Repositorio | Responsabilidad |
| --- | --- | --- |
| Aplicación móvil | [Alex-frog064/cludify](https://github.com/Alex-frog064/cludify.git) | Cliente Expo/React Native con interfaces para familiares y cuidadores, navegación, mapas, ubicación, perfiles y consumo de la API. |
| Backend/API | [AdrianXD20/qualify](https://github.com/AdrianXD20/qualify.git) | API REST: usuarios, autenticación, datos de cuidadores y familiares, servicios, ubicación en tiempo real y geocercas. |

**Cómo se relacionan.** La aplicación móvil consume la API mediante endpoints REST y puede recibir eventos en tiempo real por Socket.IO. El despliegue actual de la API está disponible en Render.

## Stack tecnológico

<p>
  <img src="https://img.shields.io/badge/Expo-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo">
  <img src="https://img.shields.io/badge/React%20Native-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React Native">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Leaflet-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet">
  <img src="https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=flat-square&logo=openstreetmap&logoColor=white" alt="OpenStreetMap">
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Socket.IO-010101?style=flat-square&logo=socketdotio&logoColor=white" alt="Socket.IO">
  <img src="https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white" alt="JWT">
  <img src="https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=black" alt="Render">
</p>

### Cliente móvil (este repositorio)

| Categoría | Tecnología |
| --- | --- |
| Framework | Expo y React Native |
| Lenguaje | TypeScript |
| Estado | React Context y estado local |
| Almacenamiento local | AsyncStorage |
| Cartografía | OpenStreetMap y Leaflet |
| Red | API REST sobre HTTP/HTTPS (`fetch`) |
| Compilación y entrega | Expo Application Services (EAS) |
| Arquitectura | MVC adaptado a React Native |

### Backend (repositorio separado)

| Categoría | Tecnología |
| --- | --- |
| Entorno de ejecución | Node.js |
| Framework | Express |
| Base de datos | Supabase (PostgreSQL) |
| Tiempo real | Socket.IO |
| Autenticación | JWT y bcrypt |
| Arquitectura | MVC |
| Despliegue | Render |

## Arquitectura

Qualify adopta una separación basada en **MVC adaptada a React Native**:

| Capa | Qué contiene |
| --- | --- |
| **Model** | Tipos, datos de dominio, repositorios, modelos de respuesta y persistencia. |
| **View** | Pantallas, componentes reutilizables, widgets y estilos visuales. |
| **Controller** | Context API, hooks y funciones de coordinación que enlazan los eventos de la interfaz con los servicios. |

**Por qué MVC y Context.** Para el alcance actual, React Context y el estado local mantienen una separación suficiente de responsabilidades sin introducir dependencias innecesarias. La arquitectura puede evolucionar hacia Provider, MVVM o BLoC únicamente si el crecimiento del dominio lo requiere.

La inyección de dependencias se realiza mediante React Context, props y servicios con constructores explícitos, evitando acoplamiento global.

## Estructura de carpetas

```text
src/
├── api/          # Adaptadores y comunicación HTTP con servicios remotos
├── data/         # Modelos y datos de demostración
├── context/      # Estado compartido y administración de configuraciones
├── screens/      # Vistas y coordinadores de navegación
├── components/   # Componentes reutilizables de presentación
├── widgets/      # Widgets nativos y componentes específicos de plataforma
├── utils/        # Utilidades y lógica auxiliar
├── theme.ts      # Tokens y estilos visuales
├── i18n.ts       # Recursos de idioma
└── types.ts      # Contratos y tipos de dominio
```

## Instalación y ejecución local

### Requisitos previos

- Node.js compatible con Expo SDK 58.
- npm.
- Dispositivo físico o emulador Android/iOS.
- Expo CLI, disponible mediante `npx` (no requiere instalación global).

### 1. Clonar el repositorio

```bash
git clone https://github.com/Alex-frog064/cludify.git
cd cludify
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Iniciar el servidor de desarrollo

```bash
npm start
```

### 4. Ejecutar en una plataforma específica

```bash
npm run android
npm run ios
npm run web
```

> **Nota sobre módulos nativos.** En Android e iOS, Expo puede requerir una *development build* cuando se utilizan módulos nativos que no están incluidos en Expo Go.

### Verificación de calidad

```bash
npm run lint
npx tsc --noEmit
```

## Configuración

La configuración principal de la aplicación es la siguiente:

| Campo | Valor |
| --- | --- |
| Nombre | Qualify |
| Package Android | `com.qualify.app` |
| Versión | `1.0.0` |
| Orientación | Portrait |
| Interfaz | Light |
| API | `https://qualify-mo00.onrender.com/api` |
| Proyecto EAS | `f50a105e-7d04-4b3c-b35a-e2653a0ca6bf` |

**Variables de entorno:** *pendiente de completar.* La documentación actual no define variables de entorno para el cliente; la URL de la API figura como parte de la configuración principal. Si se externaliza, documentar aquí el nombre de cada variable y su valor de ejemplo.

**Ejecución del backend en local:** *pendiente de completar.* Consultar el [repositorio de la API](https://github.com/AdrianXD20/qualify.git) para los pasos de instalación y las variables que requiere. Mientras tanto, el cliente apunta al despliegue en Render.

## Comunicación con el backend (API y networking)

Los recursos REST del backend se exponen bajo:

```text
https://qualify-mo00.onrender.com/api
```

El adaptador de autenticación (`src/api/`) implementa solicitudes `fetch` con:

- Timeout configurable.
- Encabezado `Content-Type: application/json`.
- Encabezado `Authorization: Bearer <token>` cuando el endpoint está protegido.
- Captura de respuestas JSON o texto.
- Traducción de errores HTTP a mensajes comprensibles.
- Manejo de errores de red y de timeout.

**Ejemplos de recursos disponibles**

| Recurso | Uso |
| --- | --- |
| `/usuarios` | Gestión de usuarios |
| `/auth/login` | Inicio de sesión |
| `/auth/recuperar-password` | Solicitud de recuperación de contraseña |
| `/auth/restablecer-password` | Restablecimiento de contraseña |
| `/cuidadores/:id/foto` | Foto del cuidador |

**Protocolos contemplados:** HTTP/HTTPS, REST y WebSocket/Socket.IO para datos en tiempo real.

**Mapas.** Las ubicaciones y las rutas cartográficas usan el proveedor público de OpenStreetMap. Para tráfico elevado debe configurarse un proveedor de teselas acorde con las políticas de producción.

## Almacenamiento y datos

| Nivel | Mecanismo | Descripción |
| --- | --- | --- |
| Local | `@react-native-async-storage/async-storage` | Preferencias y datos locales livianos. |
| Demostración | `src/data/caregivers.ts` | Fuente local de cuidadores mientras no exista integración completa. |
| Remoto | API REST (Supabase/PostgreSQL en el backend) | Fuente de verdad para usuarios, servicios y ubicaciones. |

Los datos de cuidadores, mensajes, solicitudes y perfiles pueden sustituirse progresivamente por repositorios respaldados por la base de datos remota.

**Diseño offline (objetivo).** Debe cachear datos públicos, conservar los cambios pendientes y sincronizarlos al recuperar conectividad. Para una implementación local completa puede adoptarse SQLite o una solución equivalente; para sincronización multiusuario, Firestore, MySQL u otro backend.

## Permisos

La configuración actual declara permisos para:

| Permiso | Finalidad |
| --- | --- |
| Cámara | Capturar una fotografía de perfil o de verificación. |
| Galería | Seleccionar imágenes. |
| Ubicación (mientras la app está en uso) | Mostrar la ubicación o establecer una zona de servicio. |

Los permisos se solicitan en el momento de uso y la aplicación conserva una alternativa funcional cuando el usuario los rechaza. En el caso de la ubicación, se utiliza una zona demostrativa si no existe autorización.

## Seguridad

Prácticas y lineamientos adoptados:

- Enviar siempre la información sensible mediante HTTPS.
- Mantener claves privadas, credenciales de firma y variables secretas fuera del repositorio.
- Almacenar tokens con mecanismos seguros y aplicar expiración y revocación.
- Validar entradas tanto en cliente como en servidor.
- Restringir operaciones por rol y validar la autorización en cada endpoint.
- Registrar eventos sin incluir contraseñas, tokens ni datos personales innecesarios.
- Mantener dependencias actualizadas y ejecutar análisis estáticos y dinámicos.
- Diseñar cada flujo considerando el [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/): interacción insegura, almacenamiento inseguro, autenticación débil y control de permisos.

**Autenticación.** El backend es la fuente de autorización (JWT). Firebase Authentication se contempla como posible proveedor de identidad, conservando al backend como autoridad de permisos.

## Testing

La estrategia recomendada cubre tres niveles:

| Nivel | Alcance |
| --- | --- |
| **Unitarias** | Transformaciones de datos, validaciones, utilidades y llamadas a servicios. |
| **De widgets/componentes** | Estados de pantallas, componentes condicionales, formularios y accesibilidad. |
| **De integración** | Autenticación, navegación, permisos, solicitudes, ubicación y persistencia. |

**Estado actual.** Los únicos comandos de verificación disponibles hoy son:

```bash
npm run lint
npx tsc --noEmit
```

Antes de una versión estable deben añadirse scripts de prueba en `package.json` y ejecutar el conjunto automatizado en integración continua (CI). *Pendiente de completar.*

## Estado de implementación

Para evitar ambigüedades, esta tabla distingue lo que ya existe de lo que está definido como estrategia o pendiente.

| Área | Estado | Detalle |
| --- | --- | --- |
| Arquitectura MVC | Implementado | Estructura `src/` descrita arriba. |
| Navegación y pantallas por rol | Implementado | Registro, login, exploración, perfiles y solicitudes. |
| Consumo de API con Bearer Token | Implementado | Adaptador `fetch` con timeout y manejo de errores. |
| Mapas y ubicación | Implementado | OpenStreetMap, Leaflet y ubicación del dispositivo. |
| Cámara y galería | Implementado | Mediante plugins nativos de Expo. |
| Persistencia local | Implementado | AsyncStorage. |
| Tiempo real (Socket.IO) | Contemplado | Soportado por el backend; integración en el cliente según avance del proyecto. |
| Modo offline completo | Planificado | Requiere SQLite o equivalente y sincronización. |
| Firebase Authentication | Contemplado | Opcional; el backend sigue siendo la fuente de autorización. |
| Pruebas automatizadas | Pendiente | Solo lint y typecheck disponibles. |
| Datos reales de cuidadores | Parcial | Se usan datos de demostración en `src/data/caregivers.ts`. |

## Versionado y liberación

Se aplica [Semantic Versioning](https://semver.org/) con el formato `MAJOR.MINOR.PATCH`:

- `patch`: correcciones.
- `minor`: funcionalidades compatibles.
- `major`: cambios incompatibles.

Cada versión se etiqueta en Git y se acompaña de un changelog. Se mantiene un perfil de EAS por entorno: desarrollo, preview y producción.

**Iniciar una build Android:**

```bash
npx eas-cli@latest build --platform android --profile production
```

La configuración de producción debe habilitar:

- **APK firmado** para pruebas internas o distribución controlada.
- **Android App Bundle (AAB)** para publicación en Google Play.
- Identificación del build mediante *Build Credentials*, alias y fingerprints.

### Datos de compilación y firma

| Campo | Valor |
| --- | --- |
| Arquitectura | MVC |
| Build Credentials | `vtyANDlxH4 (Default)` |
| Keystore | `JKS` |
| Key Alias | `4b879ae290c95c0b5c320fdce827fc84` |
| MD5 Fingerprint | `5B:2B:E5:7F:A2:35:5F:8B:58:04:71:2F:20:B5:CC:20` |
| SHA1 Fingerprint | `81:31:FE:53:9E:17:E3:B4:E1:34:54:55:E9:C7:47:32:0D:6A:8C:E9` |
| SHA256 Fingerprint | `87:51:CB:F6:7E:82:53:51:D4:01:31:8B:3C:AA:42:A5:23:B0:0A:08:63:4C:2F:76:A0:91:74:76:65:90:1D:D5` |

> **Importante.** Los fingerprints y metadatos anteriores son identificadores públicos de la compilación. **Nunca** se deben publicar contraseñas de keystore, claves privadas ni archivos protegidos.

## Distribución

Los artefactos pueden distribuirse mediante:

- Carpeta compartida o almacenamiento controlado.
- Releases de GitHub.
- Plataformas SaaS de distribución móvil.
- Google Play, mediante App Bundle firmado.
- Expo EAS Update, cuando se trate de cambios de JavaScript y assets compatibles.

### Compilación publicada

| Campo | Valor |
| --- | --- |
| Build ID | `040017f7-22ce-47a6-86fd-452567c42fcb` |
| Proyecto | `@frenksxr/qualify` |
| Panel de EAS | [Ver compilación en Expo](https://expo.dev/accounts/frenksxr/projects/qualify/builds/040017f7-22ce-47a6-86fd-452567c42fcb) |

### Lista de verificación previa a distribuir

1. Ejecutar lint y typecheck.
2. Ejecutar pruebas unitarias, de widgets y de integración (cuando existan).
3. Validar permisos y mapas.
4. Revisar certificados y fingerprints.
5. Confirmar variables de entorno y endpoints.
6. Registrar el changelog y la versión.

## Hoja de ruta pendiente

- Añadir scripts de prueba a `package.json` y ejecutarlos en CI.
- Sustituir progresivamente los datos de demostración por datos remotos.
- Implementar el modo offline con sincronización.
- Documentar variables de entorno y la ejecución local del backend.
- Configurar un proveedor de teselas para producción.

## Licencia

Este proyecto se distribuye bajo la [Licencia MIT](LICENSE).

## Contribuir

¿Quieres contribuir? Abre un *issue* para discutir el cambio y envía un *pull request* con una descripción clara, tras ejecutar `npm run lint` y `npx tsc --noEmit`.

---

## Colaboradores

Qualify es el resultado del trabajo conjunto de su equipo de desarrollo. Agradecemos a quienes han contribuido a su diseño, construcción y despliegue.

<table align="center">
  <tr>
    <td align="center" width="260" valign="top">
      <a href="https://github.com/FrenKsxr">
        <img src="https://github.com/FrenKsxr.png?size=200" width="130" alt="Frenyer Segura Rodriguez">
      </a>
      <br><br>
      <img src="https://img.shields.io/badge/-%20-1F6FEB?style=flat-square" width="220" height="6" alt="">
      <br>
      <strong>Frenyer Segura Rodriguez</strong>
      <br>
      <sub>Gestión del proyecto en Expo EAS</sub>
      <br><br>
      <a href="https://github.com/FrenKsxr"><img src="https://img.shields.io/badge/GitHub-FrenKsxr-1F6FEB?style=for-the-badge&logo=github&logoColor=white" alt="GitHub de FrenKsxr"></a>
    </td>
    <td align="center" width="260" valign="top">
      <a href="https://github.com/Alex-frog064">
        <img src="https://github.com/Alex-frog064.png?size=200" width="130" alt="Alex Yah">
      </a>
      <br><br>
      <img src="https://img.shields.io/badge/-%20-2EA043?style=flat-square" width="220" height="6" alt="">
      <br>
      <strong>Alex Yah</strong>
      <br>
      <sub>Aplicación móvil (Expo / React Native)</sub>
      <br><br>
      <a href="https://github.com/Alex-frog064"><img src="https://img.shields.io/badge/GitHub-Alex--frog064-2EA043?style=for-the-badge&logo=github&logoColor=white" alt="GitHub de Alex-frog064"></a>
    </td>
    <td align="center" width="260" valign="top">
      <a href="https://github.com/AdrianXDE">
        <img src="https://github.com/AdrianXDE.png?size=200" width="130" alt="Adrian (AdrianXDE)">
      </a>
      <br><br>
      <img src="https://img.shields.io/badge/-%20-D97706?style=flat-square" width="220" height="6" alt="">
      <br>
      <strong>Adrian</strong>
      <br>
      <sub>Backend y API (Node.js / Supabase)</sub>
      <br><br>
      <a href="https://github.com/AdrianXDE"><img src="https://img.shields.io/badge/GitHub-AdrianXDE-D97706?style=for-the-badge&logo=github&logoColor=white" alt="GitHub de AdrianXDE"></a>
    </td>
  </tr>
</table>

<p align="center">
  <sub>Nota: el nombre completo de Adrian y el detalle de roles están pendientes de completar.</sub>
</p>
