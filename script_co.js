/*********************
 * CONFIGURATION GLOBALE
 *********************/
const COOKIE_KEYS = {
  ORDER_DATA: "premiumZoneOrderData",
  ORDER_STATUS: "premiumZoneOrderStatus",
  ACCESS: "premiumZoneAccess",
  CONSENT: "premiumZoneConsent",
  REASON: "premiumZoneOrderReason"
};

const CONFIG = {
  FORM_SUBMIT_ENDPOINT: "https://formsubmit.co/ajax/" + btoa("preniumzoneflix@gmail.com").replace(/=/g, ''),
  REDIRECT_DELAY: 1500,
  COOKIE_EXPIRY_DAYS: 30
};

/*********************
 * ÉTAT APPLICATION
 *********************/
let ussdCopied = false;
let ussdOpened = false;
let currentProduct = null;

/*********************
 * PRODUITS DISPONIBLES
 *********************/
const products = {
  netflix: {
    label: "Netflix Premium",
    prices: {
      "1 mois": 3000, "2 mois": 5500, "3 mois": 8500,
      "4 mois": 11000, "6 mois": 17000, "12 mois": 34000
    }
  },
  prime: {
    label: "Prime Video",
    prices: {
      "1 mois": 2500, "2 mois": 4500, "3 mois": 7000,
      "4 mois": 9000, "6 mois": 14000, "12 mois": 26000
    }
  },
  iptv: {
    label: "PIPTV",
    prices: {
      "1 mois": 4000, "6 mois": 14000, "12 mois": 25000
    }
  },
  pack1: {
    label: "PACK 1 (Netflix + Prime Video)",
    prices: {
      "1 mois": 5000, "2 mois": 9000, "3 mois": 14000,
      "4 mois": 18000, "6 mois": 29000, "12 mois": 55000
    }
  },
  pack2: {
    label: "PACK 2 (Netflix + IPTV)",
    prices: {
      "1 mois": 6500, "6 mois": 29000, "12 mois": 57000
    }
  },
  pack3: {
    label: "PACK 3 (Netflix + Prime Video + IPTV)",
    prices: {
      "1 mois": 16000, "6 mois": 43000, "12 mois": 81000
    }
  },
  'snapchat premium': {
    label: "Snapchat Premium",
    prices: {
      "1 mois": 1500, "12 mois": 8500
    }
  }
};

/*********************
 * FONCTIONS UTILITAIRES
 *********************/
function setCookie(name, value, days) {
  const date = new Date();
  date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${date.toUTCString()}; path=/`;
}

function getCookie(name) {
  const nameEQ = name + "=";
  const cookies = document.cookie.split(';');
  for(let i = 0; i < cookies.length; i++) {
    let cookie = cookies[i];
    while (cookie.charAt(0) === ' ') cookie = cookie.substring(1);
    if (cookie.indexOf(nameEQ) === 0) return decodeURIComponent(cookie.substring(nameEQ.length));
  }
  return null;
}

function persistOrderData(data) {
  try {
    localStorage.setItem(COOKIE_KEYS.ORDER_DATA, JSON.stringify(data));
    localStorage.setItem(COOKIE_KEYS.ORDER_STATUS, "pending");
  } catch (e) {
    console.error("Erreur de sauvegarde localStorage:", e);
  }
}

function getPersistedOrder() {
  const orderData = localStorage.getItem(COOKIE_KEYS.ORDER_DATA) || getCookie(COOKIE_KEYS.ORDER_DATA);
  return orderData ? JSON.parse(orderData) : null;
}

function getUrlParameter(name) {
  name = name.replace(/[\[\]]/g, '\\$&');
  const regex = new RegExp('[?&]' + name + '(=([^&#]*)|&|#|$)');
  const results = regex.exec(window.location.search);
  return !results ? null : decodeURIComponent(results[2].replace(/\+/g, ' '));
}

function showFlashMessage(message, isError = false) {
  const flash = document.createElement('div');
  flash.className = `flash-message ${isError ? 'error' : ''}`;
  flash.textContent = message;
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 3000);
}

function showError(message) {
  const errorDiv = document.createElement("div");
  errorDiv.className = "error-message";
  errorDiv.innerHTML = `<p>${message}</p><p>Redirection...</p>`;
  document.body.prepend(errorDiv);
  setTimeout(() => window.location.href = "index.html", 3000);
}

/*********************
 * GESTION DES COOKIES
 *********************/
function checkCookieConsent() {
  return !!getCookie(COOKIE_KEYS.CONSENT);
}

function showCookieBanner() {
  const banner = document.createElement('div');
  banner.id = 'cookie-banner';
  banner.innerHTML = `
    <div class="cookie-content">
      <p>Nous utilisons des cookies pour sécuriser votre accès.</p>
      <button id="accept-cookies">Accepter</button>
    </div>
  `;
  document.body.appendChild(banner);

  document.getElementById('accept-cookies').addEventListener('click', () => {
    setCookie(COOKIE_KEYS.CONSENT, 'accepted', CONFIG.COOKIE_EXPIRY_DAYS);
    banner.remove();
  });
}

function saveOrderToCookie(data) {
  setCookie(COOKIE_KEYS.ORDER_DATA, JSON.stringify(data), 1);
  persistOrderData(data);
}

function getOrderFromCookie() {
  const orderData = getPersistedOrder();
  if (!orderData) throw new Error("Aucune commande trouvée");
  return orderData;
}

/*********************
 * GESTION DES PRODUITS
 *********************/
function loadProduct() {
  try {
    // Cas spécial pour Snapchat
    if (window.location.pathname.includes('commande_snap.html')) {
      currentProduct = products['snapchat premium'];
      updateProductDisplay();
      return;
    }

    // Récupération depuis l'URL
    const produitParam = getUrlParameter('produit');
    if (produitParam && products[produitParam]) {
      currentProduct = products[produitParam];
      saveOrderToCookie({ produit: currentProduct.label, statut: "pending" });
      updateProductDisplay();
      return;
    }

    // Récupération depuis les cookies
    const commande = getOrderFromCookie();
    const produitKey = Object.keys(products).find(key => 
      products[key].label === commande.produit
    );
    currentProduct = products[produitKey];
    updateProductDisplay();

  } catch (error) {
    console.error("Erreur loadProduct:", error);
    showError(`Erreur: ${error.message}`);
  }
}

function updateProductDisplay() {
  if (!currentProduct) return;

  document.getElementById("productName").textContent = `Produit : ${currentProduct.label}`;
  document.getElementById("hiddenProduit").value = currentProduct.label;

  const dureeSelect = document.getElementById("duree");
  dureeSelect.innerHTML = '<option value="">Sélectionnez une durée</option>';

  Object.keys(currentProduct.prices)
    .sort((a, b) => parseInt(a.split(' ')[0]) - parseInt(b.split(' ')[0]))
    .forEach(duree => {
      const option = document.createElement("option");
      option.value = duree;
      option.textContent = duree;
      dureeSelect.appendChild(option);
    });
}

/*********************
 * GESTION DES PRIX
 *********************/
function updatePrice() {
  if (!currentProduct) return;

  const duree = document.getElementById("duree").value;
  if (!duree) return;

  const price = currentProduct.prices[duree];
  document.getElementById("productPrice").textContent = `Prix : ${price.toLocaleString('fr-FR')} F CFA`;
  document.getElementById("hiddenPrix").value = `${duree} - ${price} F CFA`;
  updateUSSD();
}

function updateUSSD() {
  if (!currentProduct) return;

  const pays = document.getElementById("pays").value;
  const duree = document.getElementById("duree").value;
  const montant = currentProduct.prices[duree];
  const ussdBox = document.getElementById("ussd");
  const payerBtn = document.getElementById("payerBtn");

  if (!pays || !duree) {
    ussdBox.textContent = "Veuillez sélectionner un pays et une durée";
    payerBtn.disabled = true;
    return;
  }

  if (pays === "Burkina Faso") {
    const code = `*144*2*1*07416889*${montant}#`;
    ussdBox.textContent = code;
    document.getElementById("hiddenUSSD").value = code;
  } else {
    ussdBox.textContent = `💡 Transférez ${montant} F CFA au 07416889`;
    document.getElementById("hiddenUSSD").value = `Transfert ${montant} F CFA`;
  }

  ussdCopied = false;
  ussdOpened = false;
  validatePayment();
}

/*********************
 * VALIDATION
 *********************/
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
  return /^[0-9]{10,15}$/.test(phone.trim());
}

function validatePayment() {
  const pays = document.getElementById("pays").value;
  const duree = document.getElementById("duree").value;
  const nom = document.getElementById("nom").value.trim();
  const numero = document.getElementById("numero").value.trim();
  const email = document.getElementById("email").value.trim();
  const payerBtn = document.getElementById("payerBtn");

  const emailValid = isValidEmail(email);
  const phoneValid = isValidPhone(numero);

  if (!emailValid) showFlashMessage('Veuillez entrer un email valide', true);
  if (!phoneValid) showFlashMessage('Veuillez entrer un numéro valide', true);

  const champsValides = pays && duree && nom && phoneValid && emailValid;
  
  if (pays !== "Burkina Faso") {
    payerBtn.disabled = !champsValides;
  } else {
    payerBtn.disabled = !(champsValides && (ussdCopied || ussdOpened));
  }
}

/*********************
 * ACTIONS UTILISATEUR
 *********************/
function copyUSSD() {
  const ussdBox = document.getElementById("ussd");
  const code = ussdBox.textContent;
  
  if (!code.startsWith("*")) return;

  navigator.clipboard.writeText(code).then(() => {
    showFlashMessage('✔ Code copié !');
    ussdCopied = true;
    validatePayment();
  }).catch(err => {
    console.error("Erreur copie:", err);
    showFlashMessage('❌ Échec de copie', true);
  });
}

function openDialer() {
  const ussdBox = document.getElementById("ussd");
  const code = ussdBox.textContent;

  if (!code.startsWith("*")) return;

  try {
    window.location.href = `tel:${encodeURIComponent(code)}`;
    ussdOpened = true;
    validatePayment();
  } catch (error) {
    console.error("Erreur composeur:", error);
    showFlashMessage('❌ Impossible d\'ouvrir le composeur', true);
  }
}

/*********************
 * SOUMISSION FORMULAIRE
 *********************/
async function submitFormData(formData) {
  const response = await fetch(CONFIG.FORM_SUBMIT_ENDPOINT, {
    method: "POST",
    headers: { 
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      ...formData,
      _subject: `Nouvelle commande - ${formData.produit}`,
      _template: "table",
      _captcha: "false",
      _autoresponse: "Merci pour votre commande!"
    })
  });
  if (!response.ok) throw new Error(`Erreur HTTP ${response.status}`);
  return response.json();
}

async function handleSubmit(event) {
  event.preventDefault();
  const btn = document.getElementById("payerBtn");
  if (!btn) return;

  btn.disabled = true;
  btn.textContent = "Envoi en cours...";

  try {
    const formData = {
      nom: document.getElementById("nom").value.trim(),
      numero: document.getElementById("numero").value.trim(),
      email: document.getElementById("email").value.trim(),
      pays: document.getElementById("pays").value,
      duree: document.getElementById("duree").value,
      produit: currentProduct.label,
      prix: document.getElementById("hiddenPrix").value,
      code_ussd: document.getElementById("hiddenUSSD").value,
      payer_name: document.getElementById("payer_name").value.trim(),
      date: new Date().toISOString()
    };

    await submitFormData(formData);
    btn.textContent = "✅ Envoyé !";
    
    setTimeout(() => {
      window.location.href = currentProduct.label.toLowerCase().includes("snapchat") 
        ? "merci_snap.html" 
        : "confirmation.html";
    }, CONFIG.REDIRECT_DELAY);

  } catch (error) {
    console.error("Erreur soumission:", error);
    btn.disabled = false;
    btn.textContent = "✅ J'ai effectué le paiement";
    showFlashMessage("Erreur d'envoi, veuillez réessayer", true);
  }
}

/*********************
 * INITIALISATION
 *********************/
document.addEventListener("DOMContentLoaded", () => {
  checkCookieConsent();
  loadProduct();

  document.getElementById("duree").addEventListener("change", updatePrice);
  document.getElementById("pays").addEventListener("change", updateUSSD);
  document.getElementById("paymentForm").addEventListener("submit", handleSubmit);
  document.getElementById("copyBtn").addEventListener("click", copyUSSD);
  document.getElementById("dialBtn").addEventListener("click", openDialer);

  ['pays', 'duree', 'nom', 'numero', 'email', 'payer_name'].forEach(id => {
    document.getElementById(id).addEventListener('input', validatePayment);
  });
});