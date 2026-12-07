export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
};

export const TERMS_VERSION = '1.0.0';
export const LEGAL_VERSION = TERMS_VERSION;
export const LEGAL_UPDATED_AT = '2026-12-07';
export const CONSENT_STORAGE_PREFIX = 'cludify-legal-consent-v1';

export const LEGAL_SECTIONS: LegalSection[] = [
  {
    id: 'scope',
    title: '1. Objeto y alcance de la plataforma',
    paragraphs: [
      'Cludify es una herramienta tecnológica que facilita el descubrimiento de perfiles de cuidadores independientes, la consulta de información profesional que estos proporcionan y el contacto y coordinación entre las familias y dichos cuidadores. La disponibilidad de funciones puede variar según la versión de la aplicación.',
      'Cludify no contrata, asigna, dirige ni garantiza la prestación de un servicio de cuidado. Las partes usuarias deciden libremente si se contactan, qué actividades acuerdan, el lugar, horario, precio y forma de pago, así como cualquier modificación o cancelación. Salvo que una función indique expresamente lo contrario, los acuerdos de servicio se celebran directamente entre familia y cuidador, no con Cludify.',
      'La plataforma no es una agencia de empleo, bolsa de trabajo que coloque personal bajo su dirección, empresa de cuidados, institución médica u hospitalaria ni proveedor de servicios de emergencia. La aplicación no reemplaza la valoración presencial ni el criterio de profesionales de salud.',
    ],
  },
  {
    id: 'relationship',
    title: '2. Naturaleza de la relación y verificación',
    paragraphs: [
      'Cada cuidador se presenta y, en su caso, presta servicios por cuenta propia y con autonomía. El registro o uso de Cludify no crea por sí mismo una relación laboral subordinada, de representación, sociedad, asociación, mandato o franquicia entre Cludify y el cuidador, ni entre Cludify y la familia. Esta descripción no modifica la calificación que legalmente corresponda a los hechos concretos ni limita derechos irrenunciables.',
      'Las revisiones que Cludify realice sobre documentos o datos de perfil son documentales e informativas, de alcance limitado y sujetas a la información recibida. Una insignia, revisión o perfil visible no constituye garantía de identidad, vigencia de credenciales, antecedentes, aptitud, conducta futura, calidad del servicio ni seguridad; tampoco equivale a certificación oficial, recomendación médica o investigación de antecedentes, salvo que se describa de manera expresa y verificable un proceso específico.',
      'Cludify no diagnostica, prescribe, administra tratamientos ni monitorea signos vitales. El cuidador no debe presentarse como profesional de salud ni realizar actos reservados a personal autorizado cuando carezca de habilitación. En caso de urgencia, riesgo vital o delito en curso, las personas usuarias deben contactar de inmediato a los servicios oficiales; no deben esperar respuesta de la aplicación ni de su chat.',
    ],
  },
  {
    id: 'families',
    title: '3. Obligaciones de familias y demás usuarios',
    paragraphs: [
      'La persona usuaria se obliga a proporcionar información veraz, completa, vigente y lícita sobre sí misma, las personas bajo cuidado y las condiciones relevantes para coordinar el servicio. Debe contar con autorización para proporcionar datos de terceros y evitar incluir información sensible que no sea necesaria.',
      'Antes de iniciar un servicio, la familia debe explicar con claridad las necesidades, limitaciones, riesgos conocidos, rutinas y tareas solicitadas, así como los contactos y protocolos acordados. Debe procurar un domicilio y entorno razonablemente seguros, informar riesgos y proporcionar instrucciones y recursos necesarios que hayan sido acordados entre las partes.',
      'La familia debe evaluar por su cuenta la idoneidad del cuidador, confirmar directamente credenciales relevantes y acordar por escrito, cuando sea posible, las actividades, horarios, compensación, pagos, cancelaciones, transporte, sustituciones, manejo de llaves y respuesta ante incidentes. No debe solicitar actos ilegales, clínicos o fuera de la capacidad declarada del cuidador.',
      'Se prohíbe usar la plataforma para suplantar identidades, acosar, discriminar ilícitamente, explotar, cometer fraude, publicar contenido ilegal, eludir medidas de seguridad, interferir con el servicio o poner en riesgo a otra persona. Las cuentas y credenciales deben mantenerse bajo control de su titular.',
    ],
  },
  {
    id: 'caregivers',
    title: '4. Obligaciones de cuidadores independientes',
    paragraphs: [
      'El cuidador es responsable de la veracidad, vigencia y legitimidad de su identidad, experiencia, referencias, certificaciones, cédulas y demás documentos que publique. Debe actualizar su perfil y disponibilidad, y comunicar de forma oportuna cualquier cambio, limitación o impedimento que afecte el servicio acordado.',
      'El cuidador debe actuar con diligencia, honestidad, respeto, confidencialidad y trato digno, respetar la autonomía y derechos de la persona cuidada, seguir las instrucciones lícitas previamente acordadas y abstenerse de discriminación, abuso, negligencia, explotación, apropiación de bienes o divulgación no autorizada de información.',
      'El cuidador decide si acepta cada solicitud y es responsable de cumplir las obligaciones que acuerde directamente con la familia y las que le imponga la legislación aplicable. Debe rechazar tareas para las que no tenga preparación o autorización y pedir ayuda a servicios oficiales cuando la situación lo requiera.',
      'La publicación de disponibilidad o el perfil en Cludify no garantiza solicitudes, ingresos, contratación, exclusividad ni verificación integral. El cuidador debe usar la plataforma de acuerdo con estos términos y no cargar datos de terceros sin autorización o fundamento legal.',
    ],
  },
  {
    id: 'limits',
    title: '5. Incidencias, cancelaciones y responsabilidad',
    paragraphs: [
      'Cludify procura mantener disponible la herramienta, pero no garantiza operación ininterrumpida, exactitud de la información publicada por terceros, disponibilidad de un cuidador, resultado de una selección, compatibilidad personal ni que una parte cumpla un acuerdo. Puede existir indisponibilidad por mantenimiento, conectividad, fallas de terceros o causas fuera de su control.',
      'Cada parte es responsable de sus decisiones, declaraciones, conducta y obligaciones en el acuerdo directo de cuidado. Las partes deben resolver entre sí cambios, retrasos, cancelaciones, pagos, reembolsos, daños o desacuerdos del servicio, sin perjuicio de que puedan reportar hechos a Cludify o acudir a las autoridades competentes. Cludify podrá revisar reportes, restringir cuentas o adoptar medidas razonables conforme a sus políticas, pero no actúa como árbitro ni garantiza una resolución.',
      'En la medida permitida por la legislación aplicable, Cludify no responde por actos u omisiones de usuarios, cuidadores, terceros, servicios de telecomunicaciones o emergencias, ni por acuerdos celebrados directamente entre usuarios. Nada en estos términos excluye o limita responsabilidades que legalmente no puedan excluirse, derechos irrenunciables de consumidores o acciones ante autoridades competentes.',
      'Estos términos se interpretarán conforme a las leyes aplicables en México. Para controversias, las partes podrán acudir a las autoridades y tribunales competentes de Mérida, Yucatán, cuando corresponda conforme a las reglas legales de competencia. Esta referencia no priva a consumidores de los derechos, procedimientos o fueros que les reconozca la ley.',
    ],
  },
  {
    id: 'privacy',
    title: '6. Aviso de privacidad y datos personales',
    paragraphs: [
      'Responsable del tratamiento: [RAZÓN SOCIAL O NOMBRE LEGAL DEL RESPONSABLE], con domicilio en [DOMICILIO DEL RESPONSABLE], México. Contacto de privacidad y solicitudes ARCO: [CORREO O MEDIO DE CONTACTO]. Estos datos de identificación y contacto deben completarse y validarse antes de publicar la aplicación; Cludify no debe sustituirlos por datos ficticios.',
      'El responsable tratará los datos que la persona proporcione y los generados por el uso de la plataforma para crear y administrar cuentas, mostrar perfiles, facilitar contacto y coordinación, brindar soporte, proteger la seguridad, atender reportes, cumplir obligaciones legales y, cuando proceda, gestionar cobros mediante proveedores identificados. Los datos pueden incluir nombre, contacto, cuenta, perfil profesional, disponibilidad, mensajes, ubicación o datos de servicio. Los datos de salud o cuidado de una persona son sensibles cuando así los califique la ley y requieren medidas reforzadas y, cuando corresponda, consentimiento expreso y por escrito o el mecanismo legal aplicable.',
      'No ingreses datos de salud, diagnósticos, documentos de identidad ni información de terceros salvo que sea necesario, estés autorizado y la aplicación lo solicite para un propósito informado. Antes de tratar datos sensibles, el responsable debe presentar el aviso integral correspondiente, obtener la base legal y consentimiento aplicables, delimitar accesos y establecer conservación y eliminación seguras. La aceptación de estos términos no debe interpretarse como autorización ilimitada para tratar cualquier dato sensible.',
      'Los datos se conservarán solo durante el tiempo necesario para los fines informados, atender responsabilidades y cumplir obligaciones legales; se aplicarán controles administrativos, técnicos y físicos razonables y acceso limitado a quienes lo necesiten. Podrán intervenir proveedores que presten alojamiento, mensajería, soporte o pagos bajo instrucciones y medidas contractuales adecuadas. Cualquier transferencia a terceros se realizará únicamente con fundamento legal y conforme al aviso integral aplicable, incluyendo las opciones y consentimientos que correspondan.',
      'La persona titular puede solicitar acceso, rectificación, cancelación u oposición (derechos ARCO), revocar consentimiento cuando proceda o limitar el uso/divulgación, mediante [MEDIO DE CONTACTO ARCO]. La solicitud debe incluir información suficiente para identificar a la persona y describir el derecho que desea ejercer; el responsable informará el procedimiento y plazos conforme a la legislación vigente. La revocación no tendrá efectos retroactivos y puede impedir funciones que dependan del dato.',
      'El aviso integral debe indicar con precisión identidad y domicilio del responsable, datos tratados, finalidades primarias y secundarias, mecanismos para limitar uso/divulgación, transferencias, procedimiento ARCO, cambios al aviso y, en su caso, el tratamiento de datos sensibles. Consulta el aviso integral vigente en [URL O RUTA DENTRO DE LA APLICACIÓN]. La persona responsable debe completar esta información y revisar el flujo de consentimiento antes del lanzamiento.',
    ],
  },
  {
    id: 'emergency',
    title: '7. Emergencias: Mérida, Yucatán y México',
    paragraphs: [
      'ADVERTENCIA: En caso de emergencia médica, riesgo vital o delito en curso, llama inmediatamente al 911. No dependas de Cludify, de sus mensajes, del cuidador ni de la respuesta de otra persona usuaria para obtener ayuda urgente. Indica ubicación exacta, naturaleza del incidente y sigue las instrucciones de la persona operadora.',
      '911 — Emergencias en México, incluida Mérida: solicita el servicio correspondiente (policía, atención médica/ambulancia, bomberos o protección civil). Llamada gratuita conforme a la disponibilidad del servicio y de la red telefónica.',
      '089 — Denuncia anónima nacional para reportar hechos delictivos que no requieren atención inmediata. No sustituye al 911 cuando el delito está ocurriendo o existe peligro actual.',
      '072 — Atención ciudadana y reportes municipales en Mérida. Es una línea de gestión municipal, no una línea médica ni de respuesta nacional. Confirma su horario y disponibilidad con el Ayuntamiento de Mérida antes de depender de ella.',
      'Cruz Roja Mexicana, Delegación Yucatán: para una emergencia médica llama al 911 y solicita ambulancia. El número local de atención debe confirmarse en el directorio oficial por estado de Cruz Roja Mexicana; Cludify no publica un teléfono que no haya podido validar con la delegación.',
      'LOCATEL CDMX: 55 5658 1111 por WhatsApp; envía “Hola” al chatbot para orientación y servicios de la Ciudad de México. No es una línea local de Mérida ni un número nacional de emergencias. Para Yucatán, utiliza los canales estatales o municipales correspondientes.',
      'Contacto familiar de emergencia: puedes guardar un teléfono de confianza en el directorio de esta aplicación para tenerlo a mano. Se conserva localmente en este dispositivo y no se envía al cuidador ni a Cludify. El contacto familiar no reemplaza los servicios oficiales.',
    ],
  },
];
