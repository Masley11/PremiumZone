// common.js
function escapeHtml(unsafe) {
  if (!unsafe) return '';
  return unsafe.toString()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Constantes communes
const COOKIE_KEYS = {
  ORDER_DATA: "premiumZoneOrderData",
  ORDER_STATUS: "premiumZoneOrderStatus",
  ACCESS: "premiumZoneAccess",
  CONSENT: "premiumZoneConsent",
  REASON: "premiumZoneOrderReason"
};

const WHATSAPP_NUMBER = "22670929801";
const SNAPCHAT_SUPPORT = "https://wa.me/22663494954";
const WHATSAPP_SUPPORT = "https://www.snapchat.com/add/ste.ariel";

function setCookie(name, value, days) {
  const date = new Date();
  date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
  const expires = "expires=" + date.toUTCString();
  const secure = window.location.protocol === "https:" ? ";Secure" : "";
  const sameSite = ";SameSite=Strict";
  
  document.cookie = `${name}=${encodeURIComponent(value)};${expires};path=/${secure}${sameSite}`;
}

function getCookie(name) {
  const nameEQ = encodeURIComponent(name) + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1);
    if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length));
  }
  return null;
}

function deleteCookie(name) {
  document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
}

// Nouvelle fonction pour gérer localStorage
function persistOrderData(data) {
  try {
    localStorage.setItem(COOKIE_KEYS.ORDER_DATA, JSON.stringify(data));
    localStorage.setItem(COOKIE_KEYS.ORDER_STATUS, "pending");
  } catch (e) {
    console.error("Erreur de sauvegarde localStorage:", e);
  }
}

// Nouvelle fonction pour récupérer les données
function getPersistedOrder() {
  const orderData = localStorage.getItem(COOKIE_KEYS.ORDER_DATA) || getCookie(COOKIE_KEYS.ORDER_DATA);
  return orderData ? JSON.parse(orderData) : null;
}