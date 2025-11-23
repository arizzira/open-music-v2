require('dotenv').config();
const Hapi = require('@hapi/hapi');
const { Pool } = require('pg');
const Jwt = require('@hapi/jwt');
const ClientError = require('./src/exceptions/ClientError');
const albums = require('./src/api/albums');
const songs = require('./src/api/songs');
const users = require('./src/api/users');
const authentications = require('./src/api/authentications');
const playlists = require('./src/api/playlists');
const collaborations = require('./src/api/collaborations');
const activities = require('./src/api/activities'); 
const AlbumServices = require('./src/services/postgres/AlbumServices');
const SongsService = require('./src/services/postgres/SongsServices');
const UsersService = require('./src/services/postgres/UsersService');
const AuthenticationsService = require('./src/services/postgres/AuthenticationsService');
const PlaylistsService = require('./src/services/postgres/PlaylistsService');
const CollaborationsService = require('./src/services/postgres/CollaborationsService');
const ActivitiesService = require('./src/services/postgres/ActivitiesServices');
const TokenManager = require('./src/tokenize/TokenManager');
const Validators = require('./src/validations');

const init = async () => {
  const pool = new Pool();
  const albumServices = new AlbumServices(pool);
  const songsService = new SongsService(pool);
  const usersService = new UsersService(pool);
  const authenticationsService = new AuthenticationsService(pool);
  const activitiesService = new ActivitiesService(pool); 
  const collaborationsService = new CollaborationsService(pool);
  const playlistsService = new PlaylistsService(pool, activitiesService, collaborationsService); 

  const server = Hapi.server({
    port: process.env.PORT || 5000,
    host: process.env.HOST || 'localhost',
    routes: {
      cors: {
        origin: ['*'],
      },
    },
  });
  await server.register([{ plugin: Jwt }]);
  server.auth.strategy('openmusic_jwt', 'jwt', {
    keys: process.env.ACCESS_TOKEN_KEY,
    verify: {
      aud: false,
      iss: false,
      sub: false,
      maxAgeSec: process.env.ACCESS_TOKEN_AGE,
    },
    validate: (artifacts) => ({
      isValid: true,
      credentials: { id: artifacts.decoded.payload.id },
    }),
  });
  await server.register([
    {
      plugin: albums,
      options: {
        service: albumServices,
        validator: Validators.albums,
      },
    },
    {
      plugin: songs,
      options: {
        service: songsService,
        validator: Validators.songs,
      },
    },
    {
      plugin: users,
      options: {
        service: usersService,
        validator: Validators.users,
      },
    },
    {
      plugin: authentications,
      options: {
        authenticationsService,
        usersService,
        tokenManager: TokenManager,
        validator: Validators.authentications,
      },
    },
    {
      plugin: playlists,
      options: {
        service: playlistsService, 
        validator: Validators.playlists,
      },
    },
    {
      plugin: collaborations,
      options: {
        service: collaborationsService,
        validator: Validators.collaborations,
        playlistsService,
      },
    },
    {
      plugin: activities,
      options: {
        playlistsService, 
        activitiesService,
      },
    },
  ]);

  server.ext('onPreResponse', (request, h) => {
    const { response } = request;

    if (response instanceof Error) {
      console.log("Message :", response.message);
      console.log("Status  :", response.statusCode || 'NO_STATUS');
      console.log("Stack   :", response.stack);
      console.log("====================================\n");
    }

    if (response instanceof ClientError) {
      return h
        .response({
          status: 'fail',
          message: response.message,
        })
        .code(response.statusCode);
    }

    if (response.isServer && response.statusCode !== 401) {
      return h
        .response({
          status: 'error',
          message: 'Maaf, terjadi kesalahan di server.',
        })
        .code(500);
    }

    return response;
  });

  await server.start();
  console.log(`🚀 Server berjalan di ${server.info.uri}`);

  server.ext('onRequest', (request, h) => {
    console.log('>>> Incoming Request:', request.method.toUpperCase(), request.path);
    return h.continue;
  });

};

init();