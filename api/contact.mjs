import { randomUUID } from 'node:crypto';

const recipient = 'sarka@refreshstudio.cz';
const backupRecipient = 'bart@hortholdinq.cz';
const maxBodyBytes = 48_000;
const recurringSpam = 'mám zájem o další informace. kontaktujte mě prosím e-mailem — refresh studio kadaň.';
const services = new Map([
  ['human-regenerator', 'Human Regenerator'],
  ['ems-kegel-chair', 'EMS Kegel Chair'],
  ['masaze', 'Masáže'],
  ['darkovy-poukaz', 'Dárkový poukaz'],
  ['jine', 'Jiné / chci poradit'],
]);

function errorPage(status, message) {
  return new Response(
    `<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kontaktní formulář – Refresh Studio</title><main><h1>Zprávu se nepodařilo odeslat</h1><p>${message}</p><p>Můžete nám zavolat na <a href="tel:+420777938915">+420 777 938 915</a>.</p><p><a href="/kontakt">Zpět na kontakt</a></p></main></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );
}

function thankYou(markLead = false) {
  const headers = new Headers({ Location: '/dekujeme', 'Cache-Control': 'no-store' });
  if (markLead) headers.set('Set-Cookie', 'rs_ads_lead=1; Max-Age=90; Path=/dekujeme; Secure; SameSite=Lax');
  return new Response(null, {
    status: 303,
    headers,
  });
}

function unavailable() {
  return errorPage(503, 'Zkuste to prosím za chvíli nebo nám napište na sarka@refreshstudio.cz.');
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    return errorPage(403, 'Otevřete formulář přímo na webu Refresh Studia.');
  }

  const contentType = request.headers.get('content-type')?.split(';')[0].trim();
  if (contentType !== 'application/x-www-form-urlencoded') {
    return errorPage(415, 'Odešlete zprávu prosím z kontaktního formuláře.');
  }

  if (Number(request.headers.get('content-length')) > maxBodyBytes) {
    return errorPage(413, 'Zkraťte prosím svou zprávu.');
  }

  let body;
  try {
    body = await request.text();
  } catch {
    return errorPage(400, 'Zkontrolujte prosím vyplněné údaje a zkuste to znovu.');
  }
  if (Buffer.byteLength(body) > maxBodyBytes) {
    return errorPage(413, 'Zkraťte prosím svou zprávu.');
  }

  const fields = new URLSearchParams(body);
  if (fields.get('_gotcha')) {
    return errorPage(422, 'Obnovte prosím kontaktní stránku a zkuste zprávu odeslat znovu. Můžete nám také napsat na sarka@refreshstudio.cz.');
  }

  const name = (fields.get('name') || '').trim();
  const phone = (fields.get('phone') || '').trim();
  const email = (fields.get('email') || '').trim();
  const service = (fields.get('service') || '').trim();
  const message = (fields.get('message') || '').trim();
  if (
    !name || name.length > 120 || /[\r\n]/.test(name) ||
    !phone || phone.length > 40 || /[\r\n]/.test(phone) ||
    email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
    (service && !services.has(service)) || message.length > 3000
  ) {
    return errorPage(400, 'Zkontrolujte prosím jméno, telefon, e-mail a vybranou službu.');
  }

  if (!service && message.normalize('NFC').replace(/\s+/gu, ' ').toLowerCase() === recurringSpam) {
    return errorPage(422, 'Popište prosím vlastními slovy, s čím Vám můžeme pomoci.');
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    console.error('Contact email configuration missing');
    return unavailable();
  }

  const payload = {
    from,
    to: [recipient],
    bcc: [backupRecipient],
    reply_to: email,
    subject: 'Nová poptávka z webu Refresh Studio',
    text: [
      'Někdo vyplnil kontaktní formulář na webu Refresh Studio.',
      '',
      `Jméno: ${name}`,
      `Telefon: ${phone}`,
      `E-mail: ${email}`,
      `Služba: ${services.get(service) || 'Neuvedena'}`,
      '',
      'Zpráva:',
      message || 'Bez zprávy.',
    ].join('\n'),
  };
  const submittedId = fields.get('submission_id') || '';
  const submissionId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(submittedId)
    ? submittedId.toLowerCase()
    : randomUUID();

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `refreshstudio-contact/${submissionId}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      console.error('Contact email rejected by Resend', response.status);
      return unavailable();
    }
  } catch {
    console.error('Contact email could not reach Resend');
    return unavailable();
  }

  return thankYou(/(?:^|;\s*)rs_ads_consent=v1-yes(?:;|$)/.test(request.headers.get('cookie') || ''));
}
