// A tiny app for flow tests: /changelog?q=v2 shows "Release 2.0", on the port Teamtrail passes as PORT.
import http from 'node:http';

http
  .createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    res.setHeader('content-type', 'text/html');
    res.end(u.searchParams.get('q') === 'v2' ? '<h2>Release 2.0</h2>' : '<p>All releases</p>');
  })
  .listen(Number(process.env.PORT), '127.0.0.1');
