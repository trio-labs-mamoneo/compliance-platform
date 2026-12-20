<#-- Maqueta común de todas las pantallas de login de Aldía: panel de marca a la izquierda y formulario a la derecha.
     Las demás páginas del tema base (recuperar contraseña, errores, avisos…) usan esta misma macro. -->
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false others...>
<!DOCTYPE html>
<html lang="${(locale.currentLanguageTag)!'es'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>Aldía · Entrar</title>
  <#if properties.styles?has_content>
    <#list properties.styles?split(' ') as style>
      <link href="${url.resourcesPath}/${style}" rel="stylesheet">
    </#list>
  </#if>
</head>
<body class="${bodyClass}">
<div class="login">
  <section class="login__brand">
    <div class="brand">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="2" y="5" width="30" height="27" rx="5" fill="none" stroke="#F2F0FA" stroke-width="2.4"></rect><path d="M2 12h30" stroke="#F2F0FA" stroke-width="2.4"></path><path d="M10 2v6M24 2v6" stroke="#F2F0FA" stroke-width="2.4" stroke-linecap="round"></path><path d="M11 21l4 4 8-8" fill="none" stroke="#A99BF0" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"></path></svg>
      <span>Aldía</span>
    </div>
    <div class="login__leaf" aria-hidden="true">
      <div class="bigleaf">
        <div class="bigleaf__weekday">MIÉRCOLES</div>
        <div class="perforation"></div>
        <div class="bigleaf__day">20</div>
        <div class="bigleaf__month">enero de 2027</div>
        <div class="bigleaf__what">Retenciones del 4.º trimestre<br><span>Modelo 111 · Agencia Tributaria</span></div>
      </div>
      <div class="login__stamp"><b>PREPARADO</b><small>13 días antes</small></div>
    </div>
    <div>
      <p class="login__claim">Tus plazos, antes de que lleguen.</p>
      <p class="login__lead">Impuestos, licencias y caducidades de tu empresa en un solo calendario. Nada se presenta sin tu aprobación.</p>
    </div>
  </section>

  <main class="login__panel">
    <div class="login__form">
      <h1><#nested "header"></h1>
      <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
        <p class="alert alert--${message.type}" role="alert">${kcSanitize(message.summary)?no_esc}</p>
      </#if>
      <#nested "form">
      <#if displayInfo>
        <div class="login__info"><#nested "info"></div>
      </#if>
    </div>
  </main>
</div>
</body>
</html>
</#macro>
