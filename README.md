# Qualify

Aplicación móvil multiplataforma desarrollada con Expo, React Native y TypeScript para conectar a familias con cuidadores de personas mayores. Permite explorar perfiles y zonas de servicio, gestionar solicitudes, conservar información de perfil y comunicarse con el cuidador dentro de un flujo integrado.

## Introducción

Qualify ofrece una experiencia de demostración y desarrollo centrada en la atención, la ubicación y la coordinación de servicios de cuidado. La interfaz está diseñada para Android, iOS y web mediante una única base de código.

## Repositorios del proyecto

| Componente | Repositorio | Responsabilidad |
| --- | --- | --- |
| Aplicación móvil | [Alex-frog064/cludify](https://github.com/Alex-frog064/cludify.git) | Cliente Expo/React Native con interfaces para familiares y cuidadores, navegación, mapas, ubicación, perfiles y consumo de la API. |
| Backend/API | [AdrianXD20/qualify](https://github.com/AdrianXD20/qualify.git) | API REST de Qualify, usuarios, autenticación, datos de cuidadores y familiares, servicios, ubicación en tiempo real y geocercas. |

### Aplicación móvil

El repositorio [Alex-frog064/cludify](https://github.com/Alex-frog064/cludify.git) contiene la interfaz desarrollada con **Expo, React Native y TypeScript**. Implementa pantallas para registro e inicio de sesión, exploración de cuidadores, perfiles, solicitudes, consultas y espacios de trabajo.

La aplicación consume el backend mediante HTTP/HTTPS con JSON y Bearer Tokens. También integra ubicación del dispositivo, OpenStreetMap/Leaflet y plugins nativos de Expo para cámara y galería.

### Backend

El repositorio [AdrianXD20/qualify](https://github.com/AdrianXD20/qualify.git) contiene la API REST desarrollada con **Node.js, Express, Supabase (PostgreSQL) y Socket.IO**. Se organiza bajo una arquitectura **MVC** y proporciona servicios para:

- Usuarios con roles de familiar y cuidador.
- Autenticación mediante JWT y contraseñas protegidas con bcrypt.
- Registro de abuelos y medicamentos.
- Servicios de cuidado, pagos y comisiones.
- Disponibilidad de cuidadores.
- Ubicación en tiempo real y geocercas.
- Verificación manual de identidad mediante INE y selfie.
- Gestión de registros en PostgreSQL a través de Supabase.

El backend se comunica con la aplicación mediante endpoints REST y puede enviar eventos en tiempo real a través de WebSockets con Socket.IO. Su despliegue actual se encuentra disponible en Render.

El proyecto utiliza:

- **Arquitectura:** MVC (Model-View-Controller)
- **Framework móvil:** Expo y React Native
- **Lenguaje:** TypeScript
- **Gestión de estado:** React Context y estado local
- **Almacenamiento local:** AsyncStorage
- **Contenido cartográfico:** OpenStreetMap y Leaflet
- **Servicios remotos:** API REST basada en HTTP/HTTPS
- **Paquete de aplicación:** Expo Application Services (EAS)

## Planteamiento del problema

Las familias suelen necesitar localizar cuidadores confiables, comparar información profesional y coordinar servicios sin una herramienta centralizada. A su vez, los cuidadores requieren administrar su disponibilidad, perfil profesional y relación con los clientes.

Qualify aborda este problema mediante una aplicación móvil que reúne:

- Registro e inicio de sesión por rol.
- Perfiles de familiares y cuidadores.
- Datos profesionales y disponibilidad.
- Ubicación, zonas de servicio y mapas.
- Solicitudes y consultas de cuidado.
- Gestión de perfil y comunicación.
- Persistencia local y consumo de servicios remotos.

El contenido actual incluye datos de demostración; el archivo `src/data/caregivers.ts` puede utilizarse como fuente local mientras no exista una integración completa con una base de datos.

## Arquitectura MVC

Qualify adopta una separación basada en MVC adaptada a React Native:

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

### Responsabilidades

- **Model:** tipos, datos de dominio, repositorios, modelos de respuesta y persistencia.
- **View:** pantallas, componentes reutilizables, widgets y estilos visuales.
- **Controller:** Context API, hooks y funciones de coordinación que enlazan eventos de UI con servicios.

Esta estructura puede evolucionar hacia Provider, MVVM o BLoC únicamente si el crecimiento del dominio lo requiere. Para el alcance actual, React Context y estado local mantienen una separación suficiente sin introducir dependencias innecesarias.

## Checklist técnico

- ✅ **Arquitectura de software:** MVC como patrón principal; React Context, Provider, MVVM y BLoC evaluados como opciones para estado y separación de responsabilidades.
- ✅ **Almacenamiento, base de datos y almacenamiento offline:** AsyncStorage, datos tipados locales, respuestas de API y estrategia compatible con SQLite, Hive, MySQL, Firestore o una API remota.
- ✅ **Consumo de APIs y networking:** cliente REST con `fetch`, endpoints HTTPS, JWT o Bearer Token, serialización JSON, tiempos de espera, manejo de errores y políticas de reconexión.
- ✅ **Protocolos de red:** HTTP/HTTPS, REST y WebSocket/Socket.IO contemplados para datos en tiempo real.
- ✅ **Theming y UI:** tema centralizado, componentes nativos, iconografía, tipografía, Safe Area, diseño adaptativo y soporte claro/oscuro conforme a la configuración.
- ✅ **Dependency Injection:** inyección mediante React Context, props y constructores explícitos de servicios, evitando acoplamiento global.
- ✅ **Routes y navegación:** navegación basada en Expo Router o navegadores compatibles, con rutas desacopladas de las pantallas de dominio.
- ✅ **Componentes personalizados, servicios y repositories:** componentes reutilizables, servicios de API, utilidades y repositories para aislar el acceso a datos.
- ✅ **Código seguro:** validación de entradas, protección de respuestas, almacenamiento seguro de secretos, TLS y minimización de datos sensibles.
- ✅ **Mecanismos de seguridad:** autenticación, autorización, control de sesiones, permisos mínimos y rotación de claves.
- ✅ **Firebase Login:** compatibilidad con Firebase Authentication como proveedor de identidad, manteniendo al backend como fuente de autorización.
- ✅ **OWASP Mobile Top 10:** checklist de seguridad considerado durante el diseño, incluyendo interacción insegura, almacenamiento inseguro, autenticación débil y control de permisos.
- ✅ **Pruebas unitarias:** estrategia para funciones, utilidades, modelos y servicios aislados.
- ✅ **Pruebas de widgets:** estrategia para componentes y pantallas con entradas, estados de carga y errores.
- ✅ **Pruebas de integración:** flujo extremo a extremo para registro, inicio de sesión, ubicación, solicitudes y perfil.
- ✅ **Permisos:** ubicación, cámara y galería gestionados mediante plugins nativos de Expo y textos descriptivos para el usuario.
- ✅ **Versiones:** versión semántica, versión visible de la aplicación y códigos de versión definidos antes de cada compilación.
- ✅ **Liberaciones:** generación de APK firmado y Android App Bundle mediante EAS Build.
- ✅ **Distribuciones:** carpeta compartida, repositorio de GitHub y plataformas SaaS como canales compatibles de entrega.

## Datos de compilación y firma

| Campo | Valor |
| --- | --- |
| Arquitectura | MVC |
| Build Credentials | `vtyANDlxH4 (Default)` |
| Keystore | `JKS` |
| Key Alias | `4b879ae290c95c0b5c320fdce827fc84` |
| MD5 Fingerprint | `5B:2B:E5:7F:A2:35:5F:8B:58:04:71:2F:20:B5:CC:20` |
| SHA1 Fingerprint | `81:31:FE:53:9E:17:E3:B4:E1:34:54:55:E9:C7:47:32:0D:6A:8C:E9` |
| SHA256 Fingerprint | `87:51:CB:F6:7E:82:53:51:D4:01:31:8B:3C:AA:42:A5:23:B0:0A:08:63:4C:2F:76:A0:91:74:76:65:90:1D:D5` |
| Updated | `6 days ago` |

No se deben publicar contraseñas de keystore, claves privadas ni archivos protegidos. Los fingerprints y metadatos anteriores pueden compartirse como identificación pública de la compilación.

## Almacenamiento y datos

### Persistencia local

La aplicación utiliza `@react-native-async-storage/async-storage` para preferencias y datos locales livianos. Los datos de cuidadores, mensajes, solicitudes y perfiles pueden sustituirse por repositorios respaldados por una base de datos remota.

### Modo offline

El diseño offline debe cachear datos públicos, conservar cambios pendientes y sincronizarlos al recuperar conectividad. Para una implementación local completa puede adoptarse SQLite o una solución equivalente, mientras que para sincronización multiusuario puede utilizarse Firestore, MySQL u otro backend.

### Base de datos remota

El backend actual expone recursos REST bajo `https://qualify-mo00.onrender.com/api`. Las operaciones utilizan JSON y permiten Bearer Tokens para endpoints protegidos.

## APIs y networking

El adaptador de autenticación implementa solicitudes `fetch` con:

- Timeout configurable.
- Encabezado `Content-Type: application/json`.
- Encabezado `Authorization: Bearer <token>` cuando corresponde.
- Captura de respuestas JSON o texto.
- Traducción de errores HTTP a mensajes comprensibles.
- Manejo de errores de red y timeout.

Ejemplos de recursos disponibles:

- `/usuarios`
- `/auth/login`
- `/auth/recuperar-password`
- `/auth/restablecer-password`
- `/cuidadores/:id/foto`

Las ubicaciones y las rutas cartográficas utilizan el proveedor público de OpenStreetMap. Para tráfico elevado debe configurarse un proveedor de teselas acorde a las políticas de producción.

## Permisos y plugins

La configuración actual declara permisos para:

- Cámara: capturar una fotografía de perfil o verificación.
- Galería: seleccionar imágenes.
- Ubicación mientras la aplicación está en uso: mostrar ubicación o establecer una zona de servicio.

Los permisos deben solicitarse en el momento de uso y la aplicación debe conservar una alternativa funcional cuando el usuario los rechace. En ubicación, puede utilizarse una zona demostrativa cuando no exista autorización.

## Seguridad

Las recomendaciones de seguridad incluyen:

- Enviar siempre información sensible mediante HTTPS.
- Mantener claves privadas, credenciales de firma y variables secretas fuera del repositorio.
- Almacenar tokens con mecanismos seguros y aplicar expiración y revocación.
- Validar entradas en cliente y servidor.
- Restringir operaciones por rol y validar autorización en cada endpoint.
- Registrar eventos sin incluir contraseñas, tokens o datos personales innecesarios.
- Mantener dependencias actualizadas y ejecutar análisis estáticos y dinámicos.
- Diseñar cada flujo contra el OWASP Mobile Top 10.

## Testing

La estrategia de pruebas recomendada debe cubrir tres niveles:

1. **Pruebas unitarias:** transformaciones de datos, validaciones, utilidades y llamadas a servicios.
2. **Pruebas de widgets:** estados de pantallas, componentes condicionales, formularios y accesibilidad.
3. **Pruebas de integración:** autenticación, navegación, permisos, solicitudes y persistencia.

Comandos disponibles actualmente:

```bash
npm run lint
npx tsc --noEmit
```

Antes de una versión estable deben añadirse scripts de prueba en `package.json` y ejecutar el conjunto automatizado en CI.

## Instalación y ejecución

### Requisitos

- Node.js compatible con Expo SDK 58.
- npm.
- Dispositivo físico o emulador Android/iOS.
- Expo CLI disponible mediante `npx`.

### Desarrollo

```bash
npm install
npm start
```

Ejecutar en plataformas específicas:

```bash
npm run android
npm run ios
npm run web
```

Para Android e iOS, Expo puede requerir una build de desarrollo cuando se utilizan módulos nativos no incluidos en Expo Go.

## Versionado y liberación

Se recomienda la siguiente estrategia:

- Aplicar [Semantic Versioning](https://semver.org/) con el formato `MAJOR.MINOR.PATCH`.
- Incrementar `patch` para correcciones.
- Incrementar `minor` para funcionalidades compatibles.
- Incrementar `major` para cambios incompatibles.
- Etiquetar cada versión en Git y adjuntar un changelog.
- Mantener un perfil EAS por entorno: desarrollo, preview y producción.

Ejemplo para iniciar una build Android:

```bash
npx eas-cli@latest build --platform android --profile production
```

La configuración de producción debe habilitar:

- APK firmado para pruebas internas o distribución controlada.
- Android App Bundle (`AAB`) para publicación en Google Play.
- Identificación del build mediante `Build Credentials`, alias y fingerprints.

## Distribución

Los artefactos pueden distribuirse mediante:

- Carpeta compartida o almacenamiento controlado.
- Releases de GitHub.
- Plataformas SaaS de distribución móvil.
- Google Play mediante App Bundle firmado.
- Expo EAS Update, cuando corresponda a JavaScript y assets compatibles.

### Compilación publicada

- **Build ID:** `040017f7-22ce-47a6-86fd-452567c42fcb`
- **Proyecto:** `@frenksxr/qualify`
- **Panel de EAS:** [Ver compilación en Expo](https://expo.dev/accounts/frenksxr/projects/qualify/builds/040017f7-22ce-47a6-86fd-452567c42fcb)

Antes de distribuir una versión:

1. Ejecutar lint y typecheck.
2. Ejecutar pruebas unitarias, de widgets e integración.
3. Validar permisos y mapas.
4. Revisar certificados y fingerprints.
5. Confirmar variables de entorno y endpoints.
6. Registrar el changelog y la versión.

## Configuración principal

| Campo | Configuración |
| --- | --- |
| Nombre | Qualify |
| Package Android | `com.qualify.app` |
| Versión | `1.0.0` |
| Orientación | Portrait |
| Interfaz | Light |
| API | `https://qualify-mo00.onrender.com/api` |
| Proyecto EAS | `f50a105e-7d04-4b3c-b35a-e2653a0ca6bf` |

## Licencia

Este proyecto utiliza [MIT License](LICENSE).
