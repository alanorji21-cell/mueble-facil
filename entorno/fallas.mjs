// Fallas que dicen algo del equipo y no de la aplicación: se agotó el tiempo, el navegador no abrió o se cayó, no hay disco, no hay 3D.
// Al probar la aplicación cuentan como fallas. En la prueba de fuego NO valen como detección.
const AMBIENTE = /Timeout [\d.]+ms exceeded|Test timeout of|pasó de 10 minutos|browserType\.launch|Executable doesn't exist|Failed to launch|(?:browser|context|page|Target)[^\n]{0,40}(?:has been closed|crashed)|Page crashed|ENOSPC|ENOMEM|ECONNRE|EMFILE|SIGKILL|WebGL|no dejó resultado/i;
export const deAmbiente = (s) => AMBIENTE.test(s);
