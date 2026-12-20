<#-- Pantalla de entrada: correo, contraseña, "recordarme" y enlace para recuperar la contraseña. -->
<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=!messagesPerField.existsError('username','password'); section>
  <#if section = "header">
    Entra en tu cuenta
  <#elseif section = "form">
    <p class="login__sub">Con el correo con el que te dimos de alta.</p>
    <form id="kc-form-login" class="form" action="${url.loginAction}" method="post" onsubmit="login.disabled = true; return true;">
      <#if !usernameHidden??>
        <label class="field" for="username">
          <span>Correo electrónico</span>
          <input id="username" name="username" type="text" value="${(login.username!'')}" autocomplete="username" autofocus
                 aria-invalid="<#if messagesPerField.existsError('username','password')>true</#if>">
        </label>
      </#if>

      <label class="field" for="password">
        <span class="field__row">Contraseña
          <#if realm.resetPasswordAllowed><a href="${url.loginResetCredentialsUrl}">¿La has olvidado?</a></#if>
        </span>
        <input id="password" name="password" type="password" autocomplete="current-password"
               aria-invalid="<#if messagesPerField.existsError('username','password')>true</#if>">
      </label>

      <#if messagesPerField.existsError('username','password')>
        <p class="field__error" aria-live="polite">${kcSanitize(messagesPerField.getFirstError('username','password'))?no_esc}</p>
      </#if>

      <#if realm.rememberMe && !usernameHidden??>
        <label class="check">
          <input id="rememberMe" name="rememberMe" type="checkbox" <#if login.rememberMe??>checked</#if>>
          Recordarme en este equipo
        </label>
      </#if>

      <input type="hidden" id="id-hidden-input" name="credentialId" <#if auth.selectedCredential?has_content>value="${auth.selectedCredential}"</#if>>
      <button class="button" name="login" id="kc-login" type="submit">Entrar</button>
    </form>
    <p class="login__note">¿Eres gestor o profesional asociado? Entra con tu cuenta de siempre: verás los expedientes que tienes asignados.</p>
  </#if>
</@layout.registrationLayout>
