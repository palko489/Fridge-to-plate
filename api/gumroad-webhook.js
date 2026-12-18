export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};

    const saleId = body.sale_id;
    const email = body.email;
    const productPermalink = body.product_permalink || body.permalink;

    if (!saleId || !email) {
      return res.status(400).json({ error: 'Missing sale_id or email' });
    }

    // Overenie, že ide o správny produkt
    const expectedPermalink = process.env.GUMROAD_PRODUCT_PERMALINK;
    if (expectedPermalink && productPermalink !== expectedPermalink) {
      return res.status(200).json({ ignored: true, reason: 'Different product' });
    }

    // Volanie SQL funkcie v Supabase cez service_role kľúč
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/grant_gumroad_credits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceRoleKey,
        'Authorization': `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        p_sale_id: String(saleId),
        p_email: String(email),
        p_credits: 30,
        p_permalink: productPermalink || null,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Supabase error:', errorText);
      return res.status(500).json({ error: 'Database error' });
    }

    const data = await response.json();
    return res.status(200).json({ ok: true, result: data });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
