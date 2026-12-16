export type Etapa = "lejos" | "cerca" | "casi" | "hoy";

type Frases = {
  lejos: string;
  cerca: string;
  casi: string;
  manana: string;
  hoy: string;
};

export type TemaFeriado = {
  id: string;
  emoji: string;
  festivo: boolean;
  frases: Frases;
};

type TemaConBusqueda = TemaFeriado & { busca: RegExp };

const TEMAS: TemaConBusqueda[] = [
  {
    id: "anionuevo",
    busca: /ano nuevo/,
    emoji: "🥂",
    festivo: true,
    frases: {
      lejos: "Un año nuevo siempre trae ganas de arrancar.",
      cerca: "Ya se viene el año nuevo.",
      casi: "Faltan {d} días para el año nuevo.",
      manana: "Mañana arranca el año. ¡A brindar!",
      hoy: "¡Feliz año nuevo! Que venga con todo.",
    },
  },
  {
    id: "carnaval",
    busca: /carnaval/,
    emoji: "🎭",
    festivo: true,
    frases: {
      lejos: "Se viene el finde largo de Carnaval.",
      cerca: "Ya falta poco para el Carnaval.",
      casi: "Faltan {d} días. ¿Ya tenés planes?",
      manana: "Mañana arranca el Carnaval. ¿Ya tenés planes?",
      hoy: "¡Feliz Carnaval! A disfrutar el finde largo.",
    },
  },
  {
    id: "memoria",
    busca: /memoria/,
    emoji: "🕊️",
    festivo: false,
    frases: {
      lejos: "Una fecha para tener presente.",
      cerca: "Se acerca el Día de la Memoria.",
      casi: "Faltan {d} días para el Día de la Memoria.",
      manana: "Mañana es el Día de la Memoria.",
      hoy: "Hoy es un día para recordar. Memoria, Verdad y Justicia.",
    },
  },
  {
    id: "malvinas",
    busca: /malvinas|veterano/,
    emoji: "🎖️",
    festivo: false,
    frases: {
      lejos: "Una fecha para honrar a los veteranos.",
      cerca: "Se acerca un día para recordar a Malvinas.",
      casi: "Faltan {d} días para recordar a Malvinas.",
      manana: "Mañana recordamos a Malvinas.",
      hoy: "Hoy honramos a los veteranos y a los caídos.",
    },
  },
  {
    id: "viernessanto",
    busca: /santo|pascua/,
    emoji: "🕯️",
    festivo: false,
    frases: {
      lejos: "Se viene Semana Santa.",
      cerca: "Ya falta poco para Semana Santa.",
      casi: "Faltan {d} días para el finde largo de Pascuas.",
      manana: "Mañana arranca el finde largo de Pascuas.",
      hoy: "Buen finde largo de Pascuas.",
    },
  },
  {
    id: "trabajador",
    busca: /trabajador/,
    emoji: "🛠️",
    festivo: true,
    frases: {
      lejos: "Un día de descanso bien merecido.",
      cerca: "Ya falta poco para el Día del Trabajador.",
      casi: "Faltan {d} días para un descanso merecido.",
      manana: "Mañana no se labura. Descanso merecido.",
      hoy: "¡Feliz Día del Trabajador! Hoy toca descansar.",
    },
  },
  {
    id: "mayo",
    busca: /revolucion de mayo|25 de mayo/,
    emoji: "☂️",
    festivo: true,
    frases: {
      lejos: "Se viene el 25 de mayo.",
      cerca: "Ya se siente olor a locro.",
      casi: "Faltan {d} días. ¿Ya sabés dónde comés locro?",
      manana: "Mañana es 25. ¿Ya sabés dónde comés locro?",
      hoy: "¡Feliz 25 de mayo! Que no falte el locro.",
    },
  },
  {
    id: "guemes",
    busca: /guemes/,
    emoji: "🐎",
    festivo: true,
    frases: {
      lejos: "Una fecha para recordar a Güemes.",
      cerca: "Ya falta poco para el feriado por Güemes.",
      casi: "Faltan {d} días para el feriado.",
      manana: "Mañana es feriado por Güemes.",
      hoy: "Hoy recordamos a Güemes. Que disfrutes el día.",
    },
  },
  {
    id: "bandera",
    busca: /bandera|belgrano/,
    emoji: "🇦🇷",
    festivo: true,
    frases: {
      lejos: "Se viene el Día de la Bandera.",
      cerca: "Ya falta poco para el Día de la Bandera.",
      casi: "Faltan {d} días. Celeste y blanca, como siempre.",
      manana: "Mañana es el Día de la Bandera.",
      hoy: "¡Feliz Día de la Bandera! Celeste y blanca.",
    },
  },
  {
    id: "independencia",
    busca: /independencia/,
    emoji: "🏛️",
    festivo: true,
    frases: {
      lejos: "Se viene el 9 de julio.",
      cerca: "Ya falta poco para el Día de la Independencia.",
      casi: "Faltan {d} días. ¿Locro o empanadas?",
      manana: "Mañana es 9 de julio. ¿Locro o empanadas?",
      hoy: "¡Feliz Día de la Independencia!",
    },
  },
  {
    id: "sanmartin",
    busca: /san martin/,
    emoji: "🏔️",
    festivo: true,
    frases: {
      lejos: "Una fecha para recordar a San Martín.",
      cerca: "Ya falta poco para el feriado por San Martín.",
      casi: "Faltan {d} días para el feriado.",
      manana: "Mañana es feriado por San Martín.",
      hoy: "Hoy recordamos a San Martín. Que disfrutes el día.",
    },
  },
  {
    id: "diversidad",
    busca: /diversidad|raza/,
    emoji: "🌎",
    festivo: true,
    frases: {
      lejos: "Se viene el feriado de octubre.",
      cerca: "Ya falta poco para el finde de octubre.",
      casi: "Faltan {d} días. ¿Ya tenés plan para el finde?",
      manana: "Mañana es feriado. ¿Ya tenés plan?",
      hoy: "Hoy es el Día de la Diversidad Cultural. Que lo disfrutes.",
    },
  },
  {
    id: "soberania",
    busca: /soberania/,
    emoji: "⚓",
    festivo: true,
    frases: {
      lejos: "Se viene el feriado de noviembre.",
      cerca: "Ya falta poco para el feriado de noviembre.",
      casi: "Faltan {d} días para el feriado.",
      manana: "Mañana es feriado. A descansar.",
      hoy: "Hoy es el Día de la Soberanía Nacional. Que lo disfrutes.",
    },
  },
  {
    id: "inmaculada",
    busca: /inmaculada/,
    emoji: "⭐",
    festivo: true,
    frases: {
      lejos: "Se viene el día de armar el arbolito.",
      cerca: "Ya falta poco para armar el arbolito.",
      casi: "Faltan {d} días. ¿Ya sacaste el arbolito?",
      manana: "Mañana se arma el arbolito. ¿Ya lo sacaste?",
      hoy: "Hoy es día de armar el arbolito.",
    },
  },
  {
    id: "navidad",
    busca: /navidad/,
    emoji: "🎄",
    festivo: true,
    frases: {
      lejos: "Ya podés ir armando el arbolito.",
      cerca: "¡Ya falta poco para brindar!",
      casi: "Faltan {d} días. ¿Ya tenés los regalos?",
      manana: "Mañana es Navidad. ¿Ya tenés los regalos?",
      hoy: "¡Feliz Navidad! Que la pases lindo.",
    },
  },
  {
    id: "findeanio",
    busca: /fin de ano/,
    emoji: "🍾",
    festivo: true,
    frases: {
      lejos: "Ya podés ir pensando dónde recibís el año.",
      cerca: "Se viene el último brindis del año.",
      casi: "Faltan {d} días. ¿Ya sabés dónde brindás?",
      manana: "Mañana se termina el año. ¿Ya sabés dónde brindás?",
      hoy: "¡Último día del año! Despedilo a lo grande.",
    },
  },
];

const GENERICO: TemaFeriado = {
  id: "feriado",
  emoji: "📅",
  festivo: true,
  frases: {
    lejos: "Agendalo, ya está en el calendario.",
    cerca: "Ya falta poco para el próximo feriado.",
    casi: "Faltan {d} días para el feriado.",
    manana: "Mañana es feriado.",
    hoy: "Hoy es feriado. Que lo disfrutes.",
  },
};

const simplificar = (texto: string) =>
  texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export const temaFeriado = (nombre: string): TemaFeriado => {
  const n = simplificar(nombre);
  return TEMAS.find((t) => t.busca.test(n)) ?? GENERICO;
};

export const etapaFeriado = (dias: number, isOngoing: boolean): Etapa => {
  if (isOngoing || dias <= 0) return "hoy";
  if (dias <= 3) return "casi";
  if (dias <= 14) return "cerca";
  return "lejos";
};

export const fraseFeriado = (tema: TemaFeriado, etapa: Etapa, dias: number) => {
  if (etapa !== "casi") return tema.frases[etapa];
  if (dias === 1) return tema.frases.manana;
  return tema.frases.casi.replace("{d}", String(dias));
};

export const imagenFeriado = (id: string) =>
  `${import.meta.env.BASE_URL}feriados/${id}.webp`;
