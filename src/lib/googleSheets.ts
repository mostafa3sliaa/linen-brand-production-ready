import { google } from 'googleapis';

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];
const SPREADSHEET_ID = '1KWTEpGeVqQgSLVhV606uKJ3MC_cOlP7iOFBzmShqDk0';

// Singleton Auth + Sheets client (avoids recreating JWT & OAuth tokens on every request)
let cachedSheetsClient: ReturnType<typeof google.sheets> | null = null;

function getSheetsClient() {
  if (cachedSheetsClient) return cachedSheetsClient;

  const email = 'linen-492@mitsh-503601.iam.gserviceaccount.com';
  let key = `-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDoG0/dOBBvsgYg\n/K3FlcMZYc9ASpDOJbyfb5Z+YbPKBq02kRPxsMhOoaxLWgxMMQwyegPA4Nct+pDW\nBmFbLo9nPQFqxKeCj2iq0k3qCnjpGtWTz0mXEPn+hywe6D/tr9NgJRn8fIJOqE5d\neiCI5YCHywDN8RE1Ks2pRjVp8BbTZpoqjU7lHX8XgbHkNIgW06MMOFahO9AHCOh2\nkxiU6xZIG1Lf+ckoY1JxjGJvozm1xd6Ft7toGZ3yEOTUc+oeLFCUPBHV/3Cwrq6+\nd9qs+7ei74tuXW9+N6yaqHI+rbkRBC927sLP4BjnsxXoKUrb0yDqmKVOMBG5omY+\njZA/plOnAgMBAAECggEANKbBaqLFo7jECCaZerk6zR6xZ1mi2IiZ7abgAiJCqQDz\nuO2XExvxjFjDX0J5iK0Vobuo709xsIXm5g4Ddq4srJQbpq8eepDygtF7CCzA+cvz\nB/kdLe4Vb6YVHZu8qLvaXLR93RcXbiVixXSnPbal/efQcmcNaryfc5cwFax3WRO+\nKarWr6QPwbIklKtfakUL20evxlYCQIQd4sQu26EN8d4ga0Cw02FkOoArIUQqipMW\npS025hAVBCs1DSPrSXlYDDcQ9s8TcUay646aPeXVf4Cw89E2Lnj/xMPNJRaykK5y\nTjlESVxC8vKqXZOK2QSZOITKe0b+AM3wZF4xCA3Z2QKBgQD3RP0Z0SDxkDj2e5eL\nl2KuVR95jFvGOUgwSvQpvTODZ9wCF7jacYeArNpjqFmV05AHn5n9Wz5XUyesINKG\n3CAk1v1ZNuL/5zvg8nxPQGeb4/QlZOR39BFPFOIE74vVeM+c/B8zMr1zQ1232RSw\nj7+99STDXfTwM8VaN1cO9TqGyQKBgQDwTUUw9n4/GItk7MBJJCi5irzkG1y3t0ZC\n+T4lcQ/gULfQzkvDMJC65L5L7vdDbA22lvnPzJeVPhr5hAst+QhmOccMWNGUy9tX\nuVd1nXbwi0akTdma7X9CT38nwEmG0wUSPXJDZW/JduEnQs1W4VApAMzmpZmsD4mq\nK7EfCceO7wKBgDsGQNSU0yRWpQJRZk9wB6JNt4GwO4gJzG2atsXv4AgSFrZ5KysZ\nxpq0qDz5xsi5A7yOIJgV27/Ence83gRLL3Eb0MYnD/C+JdEAkSPp39GajIEQoGjx\n3d/ewEUlWV/Pwt9aX6g9CHQnNIvaSdILvl190xS/rORZt1Zdt25eo2XhAoGBAIyN\n1cO+2bcUJyyAIjRl1wA3uyZ9Lq0yoQE5gfUqfYvKCsoycDQaKv12ICyP+MbR4++B\nvVqjI6KisepyJovcVuJcNyXsqaGr338fJJ3h3ZjzDf26n2Y0NjRWBVz95sPal+PE\nVxo+sbUYOLfbJfoETfu9wRvDjvAKIo6Lgc1Szgu3AoGBAJOGJnjQib8MdRTTCRlh\n6Ai2/dAW+eDJ/5Fd74INJgk7kII5n16a6tGypLW9fbitcWf78S9oCiYcKvzfgqdc\nbSw9VqgwoCt79MJsPHdMJ93CFpTU/KdtMs/rnBQP1zrIoYa1mCQd4rq8lNM0CdQh\n330dRjh/8PGqEM8xBDLnq9qx\n-----END PRIVATE KEY-----\n`;

  if (!email || !key) return null;
  key = key.replace(/\\n/g, '\n');

  const auth = new google.auth.JWT({
    email,
    key,
    scopes: SCOPES,
  });

  cachedSheetsClient = google.sheets({ version: 'v4', auth });
  return cachedSheetsClient;
}

// High-traffic TTL cache + in-flight request deduplication for store config (Products + Pixel settings)
type StoreConfigData = {
  settings: {
    fbPixelId: string;
    tiktokPixelId: string;
    snapPixelId: string;
  };
  products: any[];
};

const CONFIG_CACHE_TTL_MS = 60 * 1000; // 60 seconds: handles thousands of visitors on 1 Sheet read/min
let configCache: { data: StoreConfigData; expiresAt: number } | null = null;
let inflightConfigPromise: Promise<StoreConfigData> | null = null;

export function invalidateStoreConfigCache() {
  configCache = null;
  inflightConfigPromise = null;
}

// Short cache for orders list (invalidated immediately on write)
const ORDERS_CACHE_TTL_MS = 10 * 1000;
let ordersCache: { rows: any[][]; expiresAt: number } | null = null;

export function invalidateOrdersCache() {
  ordersCache = null;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function appendOrderToSheet(orderData: any[]) {
  const sheets = getSheetsClient();
  if (!sheets) {
    console.warn("Google Sheets credentials missing. Skipping sheet update.");
    return false;
  }

  // Up to 3 retries with backoff + jitter so viral traffic bursts never drop orders
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Orders!A:Z',
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [orderData],
        },
      });
      invalidateOrdersCache();
      return true;
    } catch (error) {
      console.error(`Failed to append to Google Sheets (attempt ${attempt + 1}/3):`, error);
      if (attempt < 2) {
        const backoff = (attempt + 1) * 400 + Math.floor(Math.random() * 250);
        await delay(backoff);
      }
    }
  }
  return false;
}

export async function getOrdersFromSheet(forceFresh = false) {
  if (!forceFresh && ordersCache && Date.now() < ordersCache.expiresAt) {
    return ordersCache.rows;
  }

  const sheets = getSheetsClient();
  if (!sheets) return [];

  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Orders!A:Z',
    });
    const rows = res.data.values || [];
    ordersCache = { rows, expiresAt: Date.now() + ORDERS_CACHE_TTL_MS };
    return rows;
  } catch (error) {
    console.error("Error fetching orders:", error);
    return ordersCache?.rows || [];
  }
}

export async function updateOrderStatus(orderId: string, status: string) {
  const sheets = getSheetsClient();
  if (!sheets) return false;

  try {
    const rows = await getOrdersFromSheet(true);
    const rowIndex = rows.findIndex((r: any) => r[0] === orderId);

    if (rowIndex === -1) return false;

    const range = `Orders!L${rowIndex + 1}`;
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[status]],
      },
    });
    invalidateOrdersCache();
    return true;
  } catch (error) {
    console.error("Error updating order:", error);
    return false;
  }
}

async function ensureSheetExists(sheets: ReturnType<typeof google.sheets>, sheetTitle: string) {
  try {
    const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
    const exists = meta.data.sheets?.some((s: any) => s.properties?.title === sheetTitle);
    if (!exists) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        requestBody: {
          requests: [
            {
              addSheet: {
                properties: { title: sheetTitle },
              },
            },
          ],
        },
      });
    }
    return true;
  } catch (e: any) {
    console.error(`Error ensuring sheet ${sheetTitle}:`, e.message || e);
    return false;
  }
}

async function fetchStoreConfigUncached(): Promise<StoreConfigData> {
  const defaultSettings = {
    fbPixelId: process.env.NEXT_PUBLIC_FB_PIXEL_ID || '1726555298615011',
    tiktokPixelId: process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || 'D9INTRJC77U820ARL2J0',
    snapPixelId: '',
  };

  let defaultProducts: any[] = [];
  try {
    const productsJson = await import('@/data/products.json');
    defaultProducts = productsJson.default?.products || (productsJson as any).products || [];
  } catch (e) {
    console.error("Error loading default products.json:", e);
  }

  const sheets = getSheetsClient();
  if (!sheets) {
    return { settings: defaultSettings, products: defaultProducts };
  }

  let settings = defaultSettings;
  let products = defaultProducts;

  // Single batchGet call fetches BOTH Config!A1 and Products!A:A in ONE roundtrip (2x faster, 50% less quota)
  try {
    const batchRes = await sheets.spreadsheets.values.batchGet({
      spreadsheetId: SPREADSHEET_ID,
      ranges: ['Config!A1', 'Products!A:A'],
    });

    const valueRanges = batchRes.data.valueRanges || [];
    const settingsVal = valueRanges[0]?.values?.[0]?.[0];
    if (settingsVal) {
      try {
        const parsed = JSON.parse(settingsVal);
        if (parsed && typeof parsed === 'object') {
          settings = { ...defaultSettings, ...parsed };
        }
      } catch (parseErr) {
        console.warn("Error parsing Config!A1 JSON:", parseErr);
      }
    }

    const productRows = valueRanges[1]?.values;
    if (productRows && productRows.length > 0) {
      const loadedProducts: any[] = [];
      for (const row of productRows) {
        if (row && row[0]) {
          try {
            const p = JSON.parse(row[0]);
            if (p && p.id) {
              loadedProducts.push(p);
            }
          } catch (pErr) {
            console.warn("Error parsing product row JSON:", pErr);
          }
        }
      }
      if (loadedProducts.length > 0) {
        products = loadedProducts;
      }
    }
  } catch (batchErr) {
    // Fallback if one of the sheets doesn't exist yet or Sheets briefly throttles
    if (configCache?.data) {
      return configCache.data;
    }

    try {
      const resSettings = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Config!A1',
      });
      const val = resSettings.data.values?.[0]?.[0];
      if (val) {
        const parsed = JSON.parse(val);
        if (parsed && typeof parsed === 'object') {
          settings = { ...defaultSettings, ...parsed };
        }
      }
    } catch {
      // Ignored
    }

    try {
      const resProducts = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Products!A:A',
      });
      const rows = resProducts.data.values;
      if (rows && rows.length > 0) {
        const loadedProducts: any[] = [];
        for (const row of rows) {
          if (row && row[0]) {
            try {
              const p = JSON.parse(row[0]);
              if (p && p.id) loadedProducts.push(p);
            } catch {
              // Ignored
            }
          }
        }
        if (loadedProducts.length > 0) {
          products = loadedProducts;
        }
      }
    } catch {
      // Ignored
    }
    console.warn("batchGet fallback used:", batchErr);
  }

  return { settings, products };
}

export async function getStoreConfig(options?: { bypassCache?: boolean }): Promise<StoreConfigData> {
  const bypass = options?.bypassCache === true;

  if (!bypass && configCache && Date.now() < configCache.expiresAt) {
    return configCache.data;
  }

  if (!bypass && inflightConfigPromise) {
    return inflightConfigPromise;
  }

  const promise = fetchStoreConfigUncached()
    .then((data) => {
      configCache = { data, expiresAt: Date.now() + CONFIG_CACHE_TTL_MS };
      return data;
    })
    .finally(() => {
      if (inflightConfigPromise === promise) {
        inflightConfigPromise = null;
      }
    });

  if (!bypass) {
    inflightConfigPromise = promise;
  }

  return promise;
}

export async function saveStoreConfig(newConfig: { settings?: any; products?: any[] }) {
  const sheets = getSheetsClient();
  if (!sheets) return false;

  let success = true;

  if (newConfig.settings) {
    try {
      await ensureSheetExists(sheets, 'Config');
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Config!A1',
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [[JSON.stringify(newConfig.settings)]],
        },
      });
    } catch (e) {
      console.error("Failed to save settings to Google Sheets:", e);
      success = false;
    }
  }

  if (newConfig.products) {
    try {
      await ensureSheetExists(sheets, 'Products');

      try {
        await sheets.spreadsheets.values.clear({
          spreadsheetId: SPREADSHEET_ID,
          range: 'Products!A:A',
        });
      } catch {
        // Ignored
      }

      if (newConfig.products.length > 0) {
        const rows = newConfig.products.map((p) => [JSON.stringify(p)]);
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `Products!A1:A${rows.length}`,
          valueInputOption: 'USER_ENTERED',
          requestBody: {
            values: rows,
          },
        });
      }
    } catch (e) {
      console.error("Failed to save products to Google Sheets:", e);
      success = false;
    }
  }

  if (success) {
    invalidateStoreConfigCache();
  }

  return success;
}
