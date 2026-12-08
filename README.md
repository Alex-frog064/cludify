<div align="center">

<h1>Qualify</h1>

<p><strong>Plataforma para conectar familias con cuidadores de personas mayores</strong></p>
<p><sub>Aplicación móvil multiplataforma · API REST · Panel de administración web</sub></p>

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
  <a href="https://cludifyadmin.vercel.app/"><img src="https://img.shields.io/badge/Panel-Administraci%C3%B3n-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Panel de administración"></a>
  <a href="https://expo.dev/accounts/frenksxr/projects/qualify/builds/040017f7-22ce-47a6-86fd-452567c42fcb"><img src="https://img.shields.io/badge/Build-EAS-4630EB?style=for-the-badge&logo=expo&logoColor=white" alt="Build en EAS"></a>
</p>

</div>

---

**Qualify** conecta a familias con cuidadores de personas mayores. Permite explorar perfiles y zonas de servicio, gestionar solicitudes de cuidado, mantener la información de perfil y comunicarse con el cuidador dentro de un flujo integrado. El ecosistema se compone de **tres piezas**: la app móvil (Expo / React Native), el backend (API REST) y un **panel web de administración** para supervisar ambas áreas del sistema.

> Este repositorio contiene el **cliente móvil**. El backend y el panel de administración se describen en [Ecosistema Qualify](#ecosistema-qualify).

## Accesos rápidos

| Recurso | Enlace |
| --- | --- |
| 📱 App móvil (este repositorio) | [Alex-frog064/cludify](https://github.com/Alex-frog064/cludify.git) |
| ⚙️ Backend / API | [AdrianXD20/qualify](https://github.com/AdrianXD20/qualify.git) |
| 🛡️ Panel de administración | [cludifyadmin.vercel.app](https://cludifyadmin.vercel.app/) |
| 🌐 API en producción | `https://qualify-mo00.onrender.com/api` |
| 📦 Build en EAS | [Ver compilación](https://expo.dev/accounts/frenksxr/projects/qualify/builds/040017f7-22ce-47a6-86fd-452567c42fcb) |

---

## Tabla de contenidos

1. [Visión general](#visión-general)
2. [Problema que resuelve](#problema-que-resuelve)
3. [Público objetivo y roles](#público-objetivo-y-roles)
4. [Ecosistema Qualify](#ecosistema-qualify)
5. [Panel de administración](#panel-de-administración)
6. [Funcionalidades](#funcionalidades)
7. [Stack tecnológico](#stack-tecnológico)
8. [Arquitectura](#arquitectura)
9. [Estructura de carpetas](#estructura-de-carpetas)
10. [Guía de inicio rápido](#guía-de-inicio-rápido)
11. [Configuración](#configuración)
12. [Comunicación con el backend](#comunicación-con-el-backend)
13. [Almacenamiento y datos](#almacenamiento-y-datos)
14. [Permisos](#permisos)
15. [Seguridad](#seguridad)
16. [Testing y calidad](#testing-y-calidad)
17. [Estado de implementación](#estado-de-implementación)
18. [Versionado y liberación](#versionado-y-liberación)
19. [Distribución](#distribución)
20. [Solución de problemas](#solución-de-problemas)
21. [Hoja de ruta](#hoja-de-ruta)
22. [Contribuir](#contribuir)
23. [Licencia](#licencia)
24. [Colaboradores](#colaboradores)

---

## Visión general

Qualify ofrece una experiencia centrada en tres ejes: **atención**, **ubicación** y **coordinación de servicios de cuidado**. La interfaz se construye una sola vez y se ejecuta en Android, iOS y web a partir de una única base de código.

> [!NOTE]
> El contenido actual incluye **datos de demostración**. El archivo `src/data/caregivers.ts` actúa como fuente local de cuidadores mientras no exista una integración completa con la base de datos remota.

## Problema que resuelve

Las familias suelen necesitar localizar cuidadores confiables, comparar su información profesional y coordinar los servicios sin disponer de una herramienta centralizada. Los cuidadores, por su parte, necesitan administrar su disponibilidad, su perfil profesional y su relación con los clientes. Además, la plataforma requiere supervisión para garantizar la calidad y la confianza del servicio.

Qualify aborda estas necesidades con un único ecosistema que reúne:

- Registro e inicio de sesión por rol.
- Perfiles de familiares y de cuidadores.
- Datos profesionales y disponibilidad.
- Ubicación, zonas de servicio y mapas.
- Solicitudes y consultas de cuidado.
- Gestión de perfil y comunicación.
- Supervisión centralizada mediante el panel de administración.
- Persistencia local y consumo de servicios remotos.

## Público objetivo y roles

| Rol | Necesidad principal | Herramienta |
| --- | --- | --- |
| **Familiar** | Encontrar, comparar y contactar cuidadores para una persona mayor; registrar solicitudes de cuidado. | App móvil |
| **Cuidador** | Publicar su perfil profesional, definir disponibilidad y zona de servicio, y gestionar la relación con las familias. | App móvil |
| **Administrador** | Tener una vista general de las dos áreas (familiares y cuidadores) y supervisar la operación de la plataforma. | [Panel web](https://cludifyadmin.vercel.app/) |
| **Desarrolladores y revisores** | Entender, ejecutar y extender un cliente Expo/React Native con arquitectura MVC. | Este repositorio |

## Ecosistema Qualify

Qualify se divide en componentes con responsabilidades separadas:

| Componente | Repositorio / URL | Responsabilidad |
| --- | --- | --- |
| **Aplicación móvil** | [Alex-frog064/cludify](https://github.com/Alex-frog064/cludify.git) | Cliente Expo/React Native con interfaces para familiares y cuidadores, navegación, mapas, ubicación, perfiles y consumo de la API. |
| **Backend / API** | [AdrianXD20/qualify](https://github.com/AdrianXD20/qualify.git) | API REST: usuarios, autenticación, datos de cuidadores y familiares, servicios, ubicación en tiempo real y geocercas. |
| **Panel de administración** | [cludifyadmin.vercel.app](https://cludifyadmin.vercel.app/) | Vista administrativa general de las dos áreas del sistema. Desplegado en Vercel. |

### Diagrama de arquitectura general

```mermaid
flowchart LR
    F["👨‍👩‍👧 Familiar<br/>(App móvil)"]
    C["🧑‍⚕️ Cuidador<br/>(App móvil)"]
    A["🛡️ Administrador<br/>(Panel web · Vercel)"]
    API["⚙️ API REST<br/>Node.js + Express<br/>(Render)"]
    DB[("🗄️ Supabase<br/>PostgreSQL")]
    WS["🔌 Socket.IO<br/>Tiempo real"]
    OSM["🗺️ OpenStreetMap<br/>Teselas"]

    F -- "HTTPS · JWT" --> API
    C -- "HTTPS · JWT" --> API
    A -- "HTTPS · JWT" --> API
    API --> DB
    API --- WS
    WS -. "eventos" .-> F
    WS -. "eventos" .-> C
    F -.-> OSM
    C -.-> OSM
```

> [!NOTE]
> El diagrama representa el diseño del ecosistema. El detalle de la integración del panel con la API se documenta en su propio repositorio (ver [Panel de administración](#panel-de-administración)).

## Panel de administración

El **panel de administración** es una aplicación web independiente que ofrece una vista general de las dos áreas de Qualify —**familiares** y **cuidadores**— para supervisar el sistema en un solo lugar.

| Campo | Detalle |
| --- | --- |
| **URL** | [https://cludifyadmin.vercel.app/](https://cludifyadmin.vercel.app/) |
| **Nombre** | Qualify \| Administración |
| **Hosting** | Vercel |
| **Usuarios** | Administradores de la plataforma |
| **Fuente de datos** | API REST de Qualify (`https://qualify-mo00.onrender.com/api`) |

**Qué permite (visión general)**

- Consultar de forma centralizada la información del área de **familiares**.
- Consultar de forma centralizada la información del área de **cuidadores**.
- Supervisar la operación general de la plataforma desde el navegador, sin instalar la app móvil.

> [!IMPORTANT]
> El acceso al panel es exclusivo para administradores. Las credenciales **no** se publican en este repositorio; solicítalas al equipo del proyecto.

> [!NOTE]
> *Pendiente de completar:* repositorio del panel, stack tecnológico (framework, librerías) y lista detallada de módulos/pantallas. Añádelos aquí cuando estén documentados.

## Funcionalidades

**Implementadas en el cliente móvil**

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

**Provistas por el panel de administración**

- Vista general de las áreas de familiares y cuidadores (ver [Panel de administración](#panel-de-administración)).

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
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel">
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

### Panel de administración

| Categoría | Tecnología |
| --- | --- |
| Tipo | Aplicación web |
| Despliegue | Vercel |
| Stack de interfaz | *Pendiente de documentar* |

## Arquitectura

Qualify adopta una separación basada en **MVC adaptada a React Native**:

| Capa | Qué contiene |
| --- | --- |
| **Model** | Tipos, datos de dominio, repositorios, modelos de respuesta y persistencia. |
| **View** | Pantallas, componentes reutilizables, widgets y estilos visuales. |
| **Controller** | Context API, hooks y funciones de coordinación que enlazan los eventos de la interfaz con los servicios. |

```mermaid
flowchart TB
    V["View<br/>screens · components · widgets"]
    CT["Controller<br/>context · hooks"]
    M["Model<br/>types · data · api"]
    EXT[("API REST · AsyncStorage")]

    V -- "eventos de usuario" --> CT
    CT -- "actualiza estado" --> V
    CT -- "solicita / persiste" --> M
    M <--> EXT
```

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

## Guía de inicio rápido

### Requisitos previos

| Requisito | Detalle |
| --- | --- |
| Node.js | Versión compatible con Expo SDK 58 |
| npm | Incluido con Node.js |
| Dispositivo | Físico o emulador Android/iOS |
| Expo CLI | Disponible vía `npx` (no requiere instalación global) |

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

> [!TIP]
> En Android e iOS, Expo puede requerir una *development build* cuando se utilizan módulos nativos que no están incluidos en Expo Go.

### Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm start` | Inicia el servidor de desarrollo de Expo. |
| `npm run android` | Abre la app en Android. |
| `npm run ios` | Abre la app en iOS. |
| `npm run web` | Abre la app en el navegador. |
| `npm run lint` | Ejecuta el análisis estático. |
| `npx tsc --noEmit` | Verifica los tipos de TypeScript sin generar archivos. |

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

## Comunicación con el backend

Los recursos REST del backend se exponen bajo:

```text
https://qualify-mo00.onrender.com/api
```

El adaptador de red (`src/api/`) implementa solicitudes `fetch` con:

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

**Ejemplo de solicitud autenticada**

```ts
const response = await fetch(`${API_URL}/usuarios`, {
  method: 'GET',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  },
});
```

**Flujo de autenticación**

```mermaid
sequenceDiagram
    participant U as Usuario
    participant App as App móvil
    participant API as API REST
    U->>App: Correo y contraseña
    App->>API: POST /auth/login
    API-->>App: JWT + datos del usuario
    App->>App: Guarda sesión (AsyncStorage)
    App->>API: Solicitudes con Bearer Token
    API-->>App: Datos según el rol
```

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
- Restringir el panel de administración únicamente a usuarios con rol de administrador.
- Registrar eventos sin incluir contraseñas, tokens ni datos personales innecesarios.
- Mantener dependencias actualizadas y ejecutar análisis estáticos y dinámicos.
- Diseñar cada flujo considerando el [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/): interacción insegura, almacenamiento inseguro, autenticación débil y control de permisos.

**Autenticación.** El backend es la fuente de autorización (JWT). Firebase Authentication se contempla como posible proveedor de identidad, conservando al backend como autoridad de permisos.

**Reporte de vulnerabilidades.** Si encuentras un problema de seguridad, no abras un *issue* público; contacta directamente a los mantenedores (ver [Colaboradores](#colaboradores)).

## Testing y calidad

La estrategia recomendada cubre tres niveles:

| Nivel | Alcance |
| --- | --- |
| **Unitarias** | Transformaciones de datos, validaciones, utilidades y llamadas a servicios. |
| **De componentes** | Estados de pantallas, componentes condicionales, formularios y accesibilidad. |
| **De integración** | Autenticación, navegación, permisos, solicitudes, ubicación y persistencia. |

**Estado actual.** Los únicos comandos de verificación disponibles hoy son:

```bash
npm run lint
npx tsc --noEmit
```

Antes de una versión estable deben añadirse scripts de prueba en `package.json` y ejecutar el conjunto automatizado en integración continua (CI). *Pendiente de completar.*

## Estado de implementación

Esta tabla distingue lo que ya existe de lo que está definido como estrategia o pendiente.

| Área | Estado | Detalle |
| --- | --- | --- |
| Arquitectura MVC | ✅ Implementado | Estructura `src/` descrita arriba. |
| Navegación y pantallas por rol | ✅ Implementado | Registro, login, exploración, perfiles y solicitudes. |
| Consumo de API con Bearer Token | ✅ Implementado | Adaptador `fetch` con timeout y manejo de errores. |
| Mapas y ubicación | ✅ Implementado | OpenStreetMap, Leaflet y ubicación del dispositivo. |
| Cámara y galería | ✅ Implementado | Mediante plugins nativos de Expo. |
| Persistencia local | ✅ Implementado | AsyncStorage. |
| Panel de administración web | ✅ Desplegado | [cludifyadmin.vercel.app](https://cludifyadmin.vercel.app/). |
| Datos reales de cuidadores | 🟡 Parcial | Se usan datos de demostración en `src/data/caregivers.ts`. |
| Tiempo real (Socket.IO) | 🔵 Contemplado | Soportado por el backend; integración en el cliente según avance del proyecto. |
| Firebase Authentication | 🔵 Contemplado | Opcional; el backend sigue siendo la fuente de autorización. |
| Modo offline completo | 🔵 Planificado | Requiere SQLite o equivalente y sincronización. |
| Pruebas automatizadas | 🔴 Pendiente | Solo lint y typecheck disponibles. |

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

> [!WARNING]
> Los fingerprints y metadatos anteriores son identificadores de la compilación, no secretos. **Nunca** se deben publicar contraseñas de keystore, claves privadas ni archivos protegidos.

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

- [ ] Ejecutar lint y typecheck.
- [ ] Ejecutar pruebas unitarias, de componentes y de integración (cuando existan).
- [ ] Validar permisos y mapas.
- [ ] Revisar certificados y fingerprints.
- [ ] Confirmar variables de entorno y endpoints.
- [ ] Verificar que la app y el panel de administración apunten a la misma API.
- [ ] Registrar el changelog y la versión.

## Solución de problemas

| Síntoma | Posible causa | Solución |
| --- | --- | --- |
| La primera petición a la API tarda o falla por *timeout* | El servicio en Render puede estar inactivo y necesitar tiempo para reactivarse. | Espera unos segundos y reintenta. |
| Un módulo nativo no funciona en Expo Go | El módulo no está incluido en Expo Go. | Usa una *development build* con EAS. |
| El mapa no carga teselas | Sin conexión o límites del proveedor público de OpenStreetMap. | Verifica la red; para producción, configura un proveedor de teselas dedicado. |
| La ubicación muestra una zona de demostración | El usuario rechazó el permiso de ubicación. | Concede el permiso en los ajustes del dispositivo. |
| Error `401` al llamar un endpoint | Token ausente, vencido o inválido. | Vuelve a iniciar sesión para obtener un nuevo JWT. |
| No puedo entrar al panel de administración | Cuenta sin rol de administrador. | Solicita acceso al equipo del proyecto. |

## Hoja de ruta

- [ ] Añadir scripts de prueba a `package.json` y ejecutarlos en CI.
- [ ] Sustituir progresivamente los datos de demostración por datos remotos.
- [ ] Implementar el modo offline con sincronización.
- [ ] Integrar eventos en tiempo real (Socket.IO) en el cliente.
- [ ] Documentar variables de entorno y la ejecución local del backend.
- [ ] Documentar el stack y los módulos del panel de administración.
- [ ] Configurar un proveedor de teselas para producción.

## Contribuir

¡Las contribuciones son bienvenidas!

1. Abre un *issue* para discutir el cambio propuesto.
2. Crea una rama a partir de la principal (por ejemplo, `feat/nombre-del-cambio` o `fix/nombre-del-error`).
3. Realiza tus cambios y verifica la calidad:
   ```bash
   npm run lint
   npx tsc --noEmit
   ```
4. Envía un *pull request* con una descripción clara de lo que cambia y por qué.

Se recomienda usar mensajes de commit descriptivos, preferiblemente siguiendo [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/) (`feat:`, `fix:`, `docs:`, `refactor:`).

## Licencia

Este proyecto se distribuye bajo la [Licencia MIT](LICENSE).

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
