/*
 * Yog Sakshi website settings (read by the site when it loads; NOT part of the code bundle).
 *
 * To connect the website to your Google Sheet backend:
 *   1. In Apps Script: Deploy -> Manage deployments -> copy the "Web app" URL (it ends in /exec).
 *   2. On GitHub, open this file (client/public/config.js), click the pencil icon, paste the URL
 *      between the quotes of apiUrl, then "Commit changes". The site redeploys in ~2 minutes.
 *
 * apiUrl   ""  = no backend yet: pages show the built-in content and online booking shows a
 *               "please WhatsApp us" message.
 * whatsapp      studio WhatsApp number, digits only with country code.
 */
window.__YS_CONFIG__ = {
  apiUrl: "https://script.google.com/macros/s/AKfycbzD6NKElahG7TIwgKvsaPGGSuGQCCOGPD8EkoY3_Py-sVJBdzt4ao9b4ZKhoHmkrgySgA/exec",
  whatsapp: "917893751525",
};
