const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const configSource = fs.readFileSync(path.join(__dirname, 'backend-config.js'), 'utf8');

function loadConfig({ hostname, protocol, savedOrigin = '' }) {
  const values = new Map(savedOrigin ? [['eco_backend_origin', savedOrigin]] : []);
  const context = {
    URL,
    window: { location: { hostname, protocol } },
    localStorage: {
      getItem: (key) => values.get(key) || null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key)
    }
  };
  vm.runInNewContext(configSource, context);
  return { window: context.window, values };
}

test('GitHub Pages does not guess a same-host or temporary backend', () => {
  const { window } = loadConfig({ hostname: 'trannguyenphatdat.github.io', protocol: 'https:' });
  assert.equal(window.ECO_BACKEND_ORIGIN, '');
});

test('local network pages target the same computer IP on port 5000', () => {
  const { window } = loadConfig({ hostname: '192.168.1.25', protocol: 'http:' });
  assert.equal(window.ECO_BACKEND_ORIGIN, 'http://192.168.1.25:5000');
});

test('HTTPS pages reject insecure API URLs and normalize saved URLs', () => {
  const { window, values } = loadConfig({
    hostname: 'trannguyenphatdat.github.io',
    protocol: 'https:',
    savedOrigin: 'http://old-api.example.com'
  });
  assert.equal(window.ECO_BACKEND_ORIGIN, '');
  assert.throws(() => window.saveEcoBackendOrigin('http://api.example.com'), /HTTPS/);
  assert.equal(window.saveEcoBackendOrigin('https://api.example.com/'), 'https://api.example.com');
  assert.equal(values.get('eco_backend_origin'), 'https://api.example.com');
});

test('temporary Cloudflare tunnels are ignored even when saved in the browser', () => {
  const { window } = loadConfig({
    hostname: 'trannguyenphatdat.github.io',
    protocol: 'https:',
    savedOrigin: 'https://old-tunnel.trycloudflare.com'
  });
  assert.equal(window.ECO_BACKEND_ORIGIN, '');
});
