export interface Movie {
  readonly id: string;
  readonly title: string;
  readonly year: number;
  readonly genres: readonly string[];
  readonly cast: readonly string[];
  readonly director: string;
  readonly minutes: number;
  readonly synopsis: string;
  readonly poster: string;
  readonly backdrop?: string;
  readonly order?: number;
}

const posters = 'https://image.tmdb.org/t/p/w500';

const backdrops = 'https://image.tmdb.org/t/p/w1280';

export const movies: readonly Movie[] = [
  {
    id: 'interstellar',
    title: 'Interstellar',
    year: 2014,
    genres: ['Science-fiction', 'Aventure', 'Drame'],
    cast: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain'],
    director: 'Christopher Nolan',
    minutes: 169,
    synopsis: 'Alors que la Terre devient inhabitable, un ancien pilote rejoint une mission qui traverse un trou de ver à la recherche d’un nouveau foyer pour l’humanité.',
    poster: posters + '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdrop: backdrops + '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
  },
  {
    id: 'inception',
    title: 'Inception',
    year: 2010,
    genres: ['Science-fiction', 'Action', 'Aventure'],
    cast: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page'],
    director: 'Christopher Nolan',
    minutes: 148,
    synopsis: 'Spécialiste de l’intrusion dans les rêves, Dom Cobb accepte une mission impossible en apparence : implanter une idée au plus profond de l’esprit d’un héritier.',
    poster: posters + '/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
    backdrop: backdrops + '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
  },
  {
    id: 'dune',
    title: 'Dune',
    year: 2021,
    genres: ['Science-fiction', 'Aventure'],
    cast: ['Timothée Chalamet', 'Rebecca Ferguson', 'Oscar Isaac'],
    director: 'Denis Villeneuve',
    minutes: 155,
    synopsis: 'Paul Atréides suit sa famille sur Arrakis, une planète désertique au centre d’une lutte pour le contrôle de la ressource la plus précieuse de l’Empire.',
    poster: posters + '/d5NXSklXo0qyIYkgV94XAgMIckC.jpg',
  },
  {
    id: 'arrival',
    title: 'Premier Contact',
    year: 2016,
    genres: ['Science-fiction', 'Drame'],
    cast: ['Amy Adams', 'Jeremy Renner', 'Forest Whitaker'],
    director: 'Denis Villeneuve',
    minutes: 116,
    synopsis: 'Lorsque des vaisseaux apparaissent partout sur Terre, une linguiste tente de comprendre le langage de leurs occupants avant que la peur ne provoque un conflit.',
    poster: posters + '/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg',
  },
  {
    id: 'parasite',
    title: 'Parasite',
    year: 2019,
    genres: ['Drame', 'Thriller'],
    cast: ['Song Kang-ho', 'Lee Sun-kyun', 'Cho Yeo-jeong'],
    director: 'Bong Joon-ho',
    minutes: 132,
    synopsis: 'En donnant des cours à la fille d’une famille fortunée, Ki-woo trouve un moyen de faire entrer ses proches dans la maison. Le plan prend une tournure inattendue.',
    poster: posters + '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
  },
  {
    id: 'spirited-away',
    title: 'Le Voyage de Chihiro',
    year: 2001,
    genres: ['Animation', 'Aventure'],
    cast: ['Rumi Hiiragi', 'Miyu Irino', 'Mari Natsuki'],
    director: 'Hayao Miyazaki',
    minutes: 125,
    synopsis: 'Chihiro découvre un monde peuplé d’esprits. Pour libérer ses parents, elle doit trouver sa place dans l’établissement de bains dirigé par la sorcière Yubaba.',
    poster: posters + '/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg',
  },
  {
    id: 'the-batman',
    title: 'The Batman',
    year: 2022,
    genres: ['Action', 'Thriller'],
    cast: ['Robert Pattinson', 'Zoë Kravitz', 'Jeffrey Wright'],
    director: 'Matt Reeves',
    minutes: 176,
    synopsis: 'À Gotham, un tueur laisse des énigmes derrière lui. En suivant ses indices, Batman remonte jusqu’aux réseaux de corruption de la ville.',
    poster: posters + '/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg',
  },
  {
    id: 'the-godfather',
    title: 'Le Parrain',
    year: 1972,
    genres: ['Drame', 'Thriller'],
    cast: ['Marlon Brando', 'Al Pacino', 'James Caan'],
    director: 'Francis Ford Coppola',
    minutes: 175,
    synopsis: 'Dans le New York de l’après-guerre, Michael Corleone se retrouve entraîné dans les affaires criminelles de sa famille après une attaque contre son père.',
    poster: posters + '/3bhkrj58Vtu7enYsRolD1fZdja1.jpg',
  },
];
