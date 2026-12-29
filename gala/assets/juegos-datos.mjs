// Contenido de los juegos de la última clase. Se puede editar sin tocar nada más.
export const JUEGOS = [
  { id: 'nunca', nombre: 'Yo nunca nunca', min: '20 min', que: 'Sale una frase, todos contestan desde el celular y la pantalla muestra quiénes sí lo hicieron.' },
  { id: 'confesion', nombre: 'El confesionario', min: '25 min', que: 'Cada quien escribe algo vergonzoso que le pasó con un cliente. Los demás adivinan de quién es.' },
  { id: 'funeral', nombre: 'El funeral del 2026', min: '15 min', que: 'Escriben qué quieren enterrar de este año, salen las lápidas y entre todos les echan tierra.' },
  { id: 'bingo', nombre: 'Bingo del fotógrafo', min: '15 min', que: 'Un cartón distinto por persona con cosas que pasaron este año. El que hace línea cuenta la historia.' },
  { id: 'propositos', nombre: 'La cápsula del 2027', min: '20 min', que: 'Cada quien promete algo para el 2027 con testigos. Queda guardado y lo leen en diciembre.' },
  { id: 'ruleta', nombre: 'La ruleta', min: 'Lo que quieras', que: 'Elige a alguien al azar y le pone un reto de 30 segundos. Sirve de relleno entre juegos.' },
];

export const NUNCA = [
  'Le bajé el precio a un cliente antes de que dijera una palabra',
  'Entregué tarde y le eché la culpa al internet',
  'Dije "eso se arregla en edición" y no se arregló',
  'Compré un lente que todavía no se paga solo',
  'Dije que tenía la agenda llena y estaba en mi cama',
  'Prendí Zoom, apagué la cámara y me fui a hacer otra cosa',
  'Trabajé sin contrato y me salió caro',
  'Hice fotos gratis para la familia y encima me reclamaron',
  'Le dije "ya casi está" a un cliente sin haber abierto el archivo',
  'Llegué a una sesión sin batería o sin tarjeta',
  'Espié a otro fotógrafo para saber cuánto cobra',
  'Dejé en visto a alguien que preguntó "¿precio?"',
  'Dije que era el paquete más vendido y nadie lo había comprado',
  'Lloré por culpa de un cliente',
  'Acepté un trabajo solo porque había comida',
  'Prometí publicar todos los días y duré una semana',
  'Usé inteligencia artificial para contestarle a un cliente enojado',
  'Borré fotos que no tenía que borrar',
  'Cobré más caro porque el cliente me cayó mal, y aceptó',
  'Subí una historia trabajando cuando no estaba trabajando',
  'Quise mandar a la mierda a un cliente y le mandé un corazón',
  'Me quedé dormido en una clase de Pablo',
  'Empecé un curso, no lo terminé y compré otro',
  'Me gasté el anticipo antes de hacer las fotos',
];

export const BINGO = [
  'Me dijeron "te aviso"', 'Subí mis precios', 'Perdí un cliente por caro', 'Me pagaron tarde', 'Edité de madrugada', 'Cerré mi venta más cara',
  'Llegó un cliente recomendado', 'Me pidieron descuento', 'Me pidieron los RAW', 'Trabajé gratis para un primo', 'Se me llenó la memoria', 'Grabé un reel con vergüenza',
  'Usaron mi foto sin permiso', 'Me cancelaron el mismo día', 'Un cliente volvió', 'Le dije que no a un cliente', 'Compré equipo nuevo', 'Hice firmar un contrato',
  'Un cliente lloró de emoción', 'Me dejaron en visto', 'Me pidieron quitar la panza', 'Falté a una clase', 'Vi una clase comiendo', 'Cobré por adelantado',
  'Me pagaron en comida', 'Trabajé un domingo', 'Se me rompió algo del equipo', 'Quise renunciar a todo',
];

export const RETOS = [
  'Di tu precio en voz alta y quédate callado 5 segundos',
  'Vende tu servicio en 20 segundos',
  'Muestra la última foto que hiciste con el celular',
  'Cuenta la venta de la que más orgullo te da este año',
  'Cuenta el peor cliente del 2026 sin decir su nombre',
  'Di qué subirías de precio mañana mismo',
  'Imita a un cliente pidiendo descuento',
  'Lee en voz alta el último mensaje que te mandó un cliente',
  'Di algo que aprendiste acá y sí aplicaste',
  'Muestra tu lugar de trabajo tal como está ahorita',
  'Echa la culpa de tu peor error del año a otro miembro',
  'Agradécele algo a alguien de la comunidad',
];

// Cartón de 16 casillas, siempre el mismo para la misma persona
export function carton(id) {
  let h = 2166136261; for (const l of id) h = Math.imul(h ^ l.charCodeAt(0), 16777619);
  const azar = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) ^ Math.imul(h ^ (h >>> 13), 3266489917)) >>> 0) / 4294967296;
  const a = BINGO.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, 16);
}
const L = [0, 1, 2, 3];
const LINEAS = [...L.map((f) => L.map((c) => f * 4 + c)), ...L.map((c) => L.map((f) => f * 4 + c)), L.map((i) => i * 5), L.map((i) => 3 + i * 3)];
export const linea = (cart, marcas) => LINEAS.find((l) => l.every((k) => marcas.includes(cart[k]))) || null;
