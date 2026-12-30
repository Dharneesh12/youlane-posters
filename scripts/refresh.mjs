// Prints a renewed Instagram token, good for another 60 days.
const url = new URL('https://graph.instagram.com/refresh_access_token');
url.search = new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: process.env.IG_TOKEN ?? '' });
const json = await (await fetch(url)).json();
if (!json.access_token) {
  console.error('Could not renew the token:', json.error?.message ?? 'unknown error');
  process.exit(1);
}
process.stdout.write(json.access_token);
