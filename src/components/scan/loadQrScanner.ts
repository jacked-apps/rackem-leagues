/**
 * @fileoverview Loads the QR scanner library on demand, so it only downloads
 * when someone opens the scanner. Its own module so tests can swap it out.
 */
export const loadQrScanner = () => import('qr-scanner').then((m) => m.default);
