
const AlbumsValidator = require('./albums');
const SongsValidator = require('./songs');
const UsersValidator = require('./users');
const AuthenticationsValidator = require('./authentications');
const PlaylistsValidator = require('./playlists');
const CollaborationsValidator = require('./collaborations'); 
module.exports = {
  albums: AlbumsValidator, 
  songs: SongsValidator,   
  users: UsersValidator,   
  authentications: AuthenticationsValidator,
  playlists: PlaylistsValidator,
  collaborations: CollaborationsValidator,
};