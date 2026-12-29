# The Works Tour website

Plain HTML, CSS and JavaScript, with no framework and nothing to install. It is a site of its own, so it stays online when the park is off.

- `index.html`, `site.js`: the front page. Its pictures were taken inside the app, and the page says so.
- `style.css`: how it looks. Up to 820 px wide the sections have a line of their own under the name, and only that line stays when the page is scrolled. It needs no script.
- Making an account, logging in, the visitor's own page and buying a pass are in the park itself (request 220): "Log in" opens `https://app.workstour.com/#signin`.
- `park.js`: whether the park is open, and every request to it.
- `.env.example`: the two addresses the pages need. Copy it to `.env`.
- `node tools/website-audit.mjs` checks the page in a real browser, and `--finger` checks it on phones and a tablet.
- `npm run website` writes `website-dist/`, the folder to put online. To look at it on this computer, serve that folder; the pages do not work opened as files.

The website keeps no data and has no server of its own. The visitor's browser sends everything to the park at `WEBSITE_PARK_URL`, which keeps the accounts and the session. The pages ask the park for `/api/health` when they open, once a minute, and when a visitor comes back to them. The ways in show only while the park answers that it is well. A page from Cloudflare saying the park cannot be reached does not count.

## Two rules about the addresses

- **The park must know the website.** Set `PARK_WEBSITES` in the park's `.env.local` to the website's address, then restart the park. It accepts accounts, profiles and passes from there, and nothing else.
- **Both must be under one domain**, such as www.workstour.com and app.workstour.com. The session cookie is not sent between different domains, so a mixed pair shows the front page but cannot keep a visitor logged in.

## Serving it from the park's computer

```powershell
npm run website:serve
```

This builds the website and serves it at `http://127.0.0.1:4175`, a program of its own beside the park's on 4173, so it still opens and says the park is offline while the park is stopped. `WEBSITE_PORT` in `website/.env` gives another port. Only this computer can reach it, so the Cloudflare tunnel that runs here has to lead to it. At Cloudflare, under Zero Trust, Networks, Tunnels, open the park's tunnel and add two public hostnames:

| Hostname            | Service                 |
| ------------------- | ----------------------- |
| `www.workstour.com` | `http://127.0.0.1:4175` |
| `workstour.com`     | `http://127.0.0.1:4175` |

The second only sends visitors on to the first. After a change to the website's files, start it again.

## Moving it to a VPS later

On a computer of its own the website stays up while the park's is off. `npm run website` makes the folder to copy there.

1. At Cloudflare, take `workstour.com` and `www.workstour.com` out of the tunnel and point them at the VPS: an A record named `@` with its IP address, and a CNAME named `www` for workstour.com.
2. On this computer, run `npm run website` and copy the folder over:

   ```powershell
   npm run website
   scp -r website-dist/* user@vps:/var/www/works-tour/
   ```

3. On the VPS, give nginx a site for it and reload:

   ```nginx
   server {
     listen 80;
     server_name workstour.com www.workstour.com;
     # One address: a session and the park's permission are for that one.
     if ($host = workstour.com) {
       return 301 https://www.workstour.com$request_uri;
     }
     root /var/www/works-tour;
     index index.html;
     charset utf-8;

     add_header X-Content-Type-Options nosniff always;
     add_header X-Frame-Options DENY always;
     add_header Referrer-Policy strict-origin-when-cross-origin always;
     # The files keep their names between versions, so a browser asks each
     # time whether it has the latest.
     add_header Cache-Control no-cache always;

     gzip on;
     gzip_types text/css text/javascript application/javascript image/svg+xml;

     error_page 404 /404.html;

     location / {
       try_files $uri $uri/ =404;
     }
   }
   ```

4. Give it a certificate with `certbot --nginx -d workstour.com -d www.workstour.com`, and set Cloudflare's SSL mode to Full (strict).

To change the addresses later: set both addresses in `website/.env`, set `PARK_WEBSITES` at the park, add the new names to the Cloudflare tunnel and to nginx, build and copy again.
