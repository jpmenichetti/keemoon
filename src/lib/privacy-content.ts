export type PrivacySection = {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

export type PrivacyContent = {
  title: string;
  effective: string;
  intro: string;
  back: string;
  analyticsProviderPrefix: string;
  analyticsProviderLink: string;
  analyticsProviderSuffix: string;
  contactEmail: string;
  sections: PrivacySection[];
};

export const privacyContent: Record<"en" | "es", PrivacyContent> = {
  en: {
    title: "Privacy policy",
    effective: "Effective December 28, 2026",
    intro: "This policy explains what Keemoon collects, why, and what is sent to other services when you use the website or connect the Keemoon MCP connector.",
    back: "Back to Keemoon",
    analyticsProviderPrefix: "Lovable collects this data for us. ",
    analyticsProviderLink: "Lovable's privacy policy",
    analyticsProviderSuffix: " explains how it handles it.",
    contactEmail: "info.toolkas@gmail.com",
    sections: [
      {
        id: "stored",
        title: "Information Keemoon stores",
        paragraphs: ["Keemoon stores the information needed to provide your learning account and remember your progress:"],
        bullets: [
          "Your Google account email address and authentication identifier when you sign in. Keemoon never receives your Google password.",
          "Your interface language, time zone, preferred daily time, and default research window.",
          "Your plan topics, goals, dates, status, week outlines, lesson titles and objectives, Markdown lessons, reference answers, sources, notes, practice attempts, progress, highlights, and final reviews.",
          "The lasting learning preferences you save and the writing rules supplied to your assistant.",
          "Anonymous snapshots of plans you choose to share, the articles you choose to publish on the blog, and your private likes. A hashed personal connector key and its last-used time if you use that legacy connection method.",
        ],
      },
      {
        id: "connector",
        title: "What the MCP connector sends",
        paragraphs: [
          "When you connect Claude or ChatGPT, your assistant can call Keemoon tools to read or change your own learning data. Keemoon receives the tool arguments and returns the requested results over HTTPS.",
          "Depending on the tool used, those results can include your settings, plans, lessons, sources, reference answers, notes, preferences, progress, final reviews, articles, liked plans, and anonymous shared-plan outlines. The assistant provider receives the results in your conversation under its own privacy terms.",
        ],
        bullets: [
          "Keemoon does not receive your entire conversation and does not read the assistant's memory, chat history, conversation summaries, or files.",
          "Only the content your assistant explicitly saves through a tool becomes a Keemoon lesson or note.",
          "OAuth access tokens authenticate the connection. Existing personal connector URLs are bearer secrets; Keemoon stores only a SHA-256 hash of those keys.",
        ],
      },
      {
        id: "sharing",
        title: "Shared plans, blog articles and full-moon cards",
        paragraphs: [
          "A plan is shared only when you choose to share it. Keemoon creates an anonymous snapshot containing its topic, goal, language, research window, outline, and selected highlights. Other Keemoon users and their connected assistants can read that snapshot. Your name, owner identifier, source-plan identifier, and like or take counts are not exposed.",
          "An article is published on the Keemoon blog only when you choose to, in the app or by telling your connected assistant to do it. Keemoon creates a separate public copy with its title, text, language, date, and the name you choose to show, if any. Anyone on the internet can read it without signing in, and search engines may index it. Your account, email, plan, notes, and private article are not exposed, and later changes to your private article do not change the public copy. You can remove it from the blog at any time; copies others already made are outside our control. We may hide an article that is abusive or unlawful.",
          "Your likes are private. Your own connected assistant can receive your liked-plan list when you ask for suggestions or start a new month.",
          "Full-moon cards and their temporary display names are generated in your browser. Keemoon does not upload the image or temporary name. If you choose Web Share, the image goes to the destination you select; downloading keeps it on your device.",
        ],
      },
      {
        id: "services",
        title: "Services we use",
        paragraphs: ["Keemoon uses these providers to operate:"],
        bullets: [
          "Lovable Cloud provides hosting, Google authentication, the application database, and error reporting.",
          "Google handles sign-in and provides the account identity used to create your Keemoon session. Authentication data is stored in your browser to keep you signed in.",
          "Google Fonts supplies the website fonts. When your browser downloads them, Google receives the technical request information needed to deliver the files.",
          "Anthropic's Claude or OpenAI's ChatGPT receives Keemoon tool results only when you choose to connect and use that assistant.",
          "Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.",
        ],
      },
      {
        id: "analytics",
        title: "Visitor analytics",
        paragraphs: [
          "Lovable's analytics uses no cookies, stores nothing on the visitor's device, doesn't keep IP addresses and doesn't identify visitors.",
          "It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and clicks.",
          "We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal.",
          "We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.",
          "Detailed data is kept for 90 days and daily summaries for a year.",
        ],
      },
      {
        id: "retention",
        title: "Retention and your choices",
        paragraphs: [
          "We keep your account and learning data while your Keemoon account is active. You can edit or remove preferences, unshare shared plans and remove your articles from the blog using the app controls.",
          "Disconnecting Claude or ChatGPT stops future connector access, but does not delete data already returned to that service or delete your Keemoon account. You can delete your account and all its data at any time from Settings, or ask us to do it through the privacy contact. Data already returned to Claude or ChatGPT stays in those services.",
          "Keemoon does not sell your personal information or use your private learning content for advertising.",
        ],
      },
      {
        id: "contact",
        title: "Privacy contact",
        paragraphs: ["For privacy questions or account-deletion requests, email"],
      },
    ],
  },
  es: {
    title: "Política de privacidad",
    effective: "Vigente desde el 28 de diciembre de 2026",
    intro: "Esta política explica qué información recopila Keemoon, con qué fin y qué datos se envían a otros servicios cuando usas el sitio o conectas el conector MCP de Keemoon.",
    back: "Volver a Keemoon",
    analyticsProviderPrefix: "Lovable recopila estos datos por nosotros. ",
    analyticsProviderLink: "La política de privacidad de Lovable",
    analyticsProviderSuffix: " explica cómo los trata.",
    contactEmail: "info.toolkas@gmail.com",
    sections: [
      {
        id: "stored",
        title: "Información que almacena Keemoon",
        paragraphs: ["Keemoon almacena la información necesaria para mantener tu cuenta de aprendizaje y recordar tu avance:"],
        bullets: [
          "El correo de tu cuenta de Google y tu identificador de autenticación cuando inicias sesión. Keemoon nunca recibe tu contraseña de Google.",
          "El idioma de la interfaz, tu zona horaria, la hora diaria que prefieres y tu período de investigación predeterminado.",
          "Los temas, objetivos, fechas y estados de tus planes; los esquemas semanales; títulos y objetivos de las píldoras; lecciones en Markdown; respuestas de referencia; fuentes; notas; intentos de práctica; avance; aprendizajes destacados y repasos finales.",
          "Las preferencias de aprendizaje duraderas que guardas y las reglas de escritura que recibe tu asistente.",
          "Copias anónimas de los planes que decides compartir, los artículos que decides publicar en el blog y tus me gusta privados. El hash de una URL personal del conector y su última fecha de uso, si utilizas ese método de conexión anterior.",
        ],
      },
      {
        id: "connector",
        title: "Qué envía el conector MCP",
        paragraphs: [
          "Cuando conectas Claude o ChatGPT, tu asistente puede llamar a las herramientas de Keemoon para leer o modificar tus propios datos de aprendizaje. Keemoon recibe los argumentos de cada herramienta y devuelve los resultados solicitados mediante HTTPS.",
          "Según la herramienta utilizada, los resultados pueden incluir tu configuración, planes, lecciones, fuentes, respuestas de referencia, notas, preferencias, avance, repasos finales, artículos, planes favoritos y esquemas anónimos de planes compartidos. El proveedor del asistente recibe los resultados dentro de tu conversación según sus propias condiciones de privacidad.",
        ],
        bullets: [
          "Keemoon no recibe toda tu conversación ni lee la memoria, el historial de chats, los resúmenes de conversaciones o los archivos del asistente.",
          "Solo el contenido que tu asistente guarda explícitamente mediante una herramienta se convierte en una lección o nota de Keemoon.",
          "Los tokens de acceso OAuth autentican la conexión. Las URL personales del conector que ya existen son secretos de acceso; Keemoon solo almacena un hash SHA-256 de esas claves.",
        ],
      },
      {
        id: "sharing",
        title: "Planes compartidos, artículos del blog y tarjetas de luna llena",
        paragraphs: [
          "Un plan solo se comparte cuando tú lo decides. Keemoon crea una copia anónima con su tema, objetivo, idioma, período de investigación, esquema y aprendizajes destacados seleccionados. Otras personas que usan Keemoon y sus asistentes conectados pueden leer esa copia. Nunca se exponen tu nombre, tu identificador de propietario, el identificador del plan original ni los conteos de me gusta o de uso.",
          "Un artículo se publica en el blog de Keemoon solo cuando tú lo decides, en la aplicación o pidiéndoselo a tu asistente conectado. Keemoon crea una copia pública separada con su título, texto, idioma, fecha y el nombre que elijas mostrar, si eliges alguno. Cualquier persona en internet puede leerla sin iniciar sesión, y los buscadores pueden indexarla. No se exponen tu cuenta, tu correo, tu plan, tus notas ni tu artículo privado, y los cambios posteriores en tu artículo privado no modifican la copia pública. Puedes quitarla del blog cuando quieras; las copias que otras personas ya hayan hecho están fuera de nuestro control. Podemos ocultar un artículo abusivo o ilegal.",
          "Tus me gusta son privados. Tu propio asistente conectado puede recibir tu lista de planes favoritos cuando le pides sugerencias o comienzas un nuevo mes.",
          "Las tarjetas de luna llena y el nombre temporal que muestran se generan en tu navegador. Keemoon no sube la imagen ni guarda el nombre temporal. Si eliges Compartir, la imagen se envía al destino que selecciones; si la descargas, queda en tu dispositivo.",
        ],
      },
      {
        id: "services",
        title: "Servicios que utilizamos",
        paragraphs: ["Keemoon utiliza estos proveedores para funcionar:"],
        bullets: [
          "Lovable Cloud proporciona el alojamiento, la autenticación con Google, la base de datos de la aplicación y el registro de errores.",
          "Google gestiona el inicio de sesión y proporciona la identidad de cuenta utilizada para crear tu sesión de Keemoon. Los datos de autenticación se guardan en tu navegador para mantener la sesión iniciada.",
          "Google Fonts proporciona las tipografías del sitio. Cuando tu navegador las descarga, Google recibe la información técnica de la solicitud necesaria para entregar los archivos.",
          "Claude, de Anthropic, o ChatGPT, de OpenAI, recibe resultados de las herramientas de Keemoon solo cuando decides conectar y usar ese asistente.",
          "Nuestro proveedor de alojamiento instala una cookie estrictamente necesaria. Garantiza que todas las páginas que cargas provengan de la misma versión del sitio. No contiene información sobre ti y vence en un plazo de 7 días.",
        ],
      },
      {
        id: "analytics",
        title: "Estadísticas de visitas",
        paragraphs: [
          "Las estadísticas de Lovable no usan cookies, no guardan nada en el dispositivo del visitante, no conservan direcciones IP y no identifican a los visitantes.",
          "Registran las páginas visitadas, el origen de las visitas, el país, el navegador, el sistema operativo y el tipo de dispositivo, cuánto tiempo permanece cada persona, la velocidad de carga de las páginas, los errores y los clics.",
          "Registramos clics y otras acciones de cada visitante, salvo que su navegador envíe una señal de Global Privacy Control.",
          "Contamos estadísticas básicas de cada visitante: páginas visitadas, tiempo en la página, velocidad de carga y errores. Esto no usa cookies y no te identifica.",
          "Los datos detallados se conservan durante 90 días y los resúmenes diarios durante un año.",
        ],
      },
      {
        id: "retention",
        title: "Conservación y tus opciones",
        paragraphs: [
          "Conservamos tu cuenta y tus datos de aprendizaje mientras tu cuenta de Keemoon esté activa. Puedes editar o eliminar preferencias, dejar de compartir planes y quitar tus artículos del blog mediante los controles de la aplicación.",
          "Desconectar Claude o ChatGPT impide futuros accesos del conector, pero no elimina los datos que ya se enviaron a ese servicio ni borra tu cuenta de Keemoon. Puedes eliminar tu cuenta y todos sus datos en cualquier momento desde Ajustes, o pedirnos que lo hagamos mediante el contacto de privacidad. Los datos que ya se enviaron a Claude o ChatGPT permanecen en esos servicios.",
          "Keemoon no vende tu información personal ni utiliza tu contenido privado de aprendizaje con fines publicitarios.",
        ],
      },
      {
        id: "contact",
        title: "Contacto de privacidad",
        paragraphs: ["Para consultas de privacidad o para solicitar la eliminación de tu cuenta, escribe a"],
      },
    ],
  },
};
