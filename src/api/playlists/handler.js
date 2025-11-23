// src/api/playlists/handler.js
const InvariantError = require('../../exceptions/InvariantError');
const NotFoundError = require('../../exceptions/NotFoundError');
const AuthorizationError = require('../../exceptions/AuthorizationError');

class PlaylistsHandler {
  // PERHATIAN: Constructor Anda sudah benar untuk saat ini karena hanya menerima service & validator
  constructor(service, validator) {
    this._service = service;
    this._validator = validator;

    this.postPlaylistHandler = this.postPlaylistHandler.bind(this);
    this.getPlaylistsHandler = this.getPlaylistsHandler.bind(this);
    this.deletePlaylistByIdHandler = this.deletePlaylistByIdHandler.bind(this);
    this.postSongToPlaylistHandler = this.postSongToPlaylistHandler.bind(this);
    this.getSongsInPlaylistHandler = this.getSongsInPlaylistHandler.bind(this);
    this.deleteSongFromPlaylistHandler = this.deleteSongFromPlaylistHandler.bind(this);
  }

  // ------------------ POST /playlists ------------------
  async postPlaylistHandler(request, h) {
    try {
      this._validator.validatePostPlaylistPayload(request.payload);
      const { name } = request.payload;
      const { id: owner } = request.auth.credentials;

      const playlistId = await this._service.addPlaylist({ name, owner });

      const response = h.response({
        status: 'success',
        message: 'Playlist berhasil ditambahkan',
        data: { playlistId },
      });
      response.code(201);
      return response;
    } catch (error) {
      if (error instanceof InvariantError) {
        return h.response({ status: 'fail', message: error.message }).code(400);
      }
      return h.response({ status: 'error', message: 'Maaf, terjadi kegagalan pada server kami.' }).code(500);
    }
  }

  // ------------------ GET /playlists ------------------
  async getPlaylistsHandler(request) {
    const { id: userId } = request.auth.credentials; // Menggunakan userId, bukan owner
    const playlists = await this._service.getPlaylists(userId); // Memanggil getPlaylists yang sudah diupdate

    return {
      status: 'success',
      data: { playlists },
    };
  }

  // ------------------ DELETE /playlists/{id} ------------------
  async deletePlaylistByIdHandler(request, h) {
    try {
      const { id } = request.params;
      const { id: owner } = request.auth.credentials;

      await this._service.verifyPlaylistOwner(id, owner); // Hanya Owner yang boleh menghapus
      await this._service.deletePlaylistById(id);

      return { status: 'success', message: 'Playlist berhasil dihapus' };
    } catch (error) {
      if (error instanceof NotFoundError) {
        return h.response({ status: 'fail', message: error.message }).code(404);
      }
      if (error instanceof AuthorizationError) {
        return h.response({ status: 'fail', message: error.message }).code(403);
      }
      return h.response({ status: 'error', message: 'Maaf, terjadi kegagalan pada server kami.' }).code(500);
    }
  }

  // ------------------ POST /playlists/{id}/songs ------------------
  async postSongToPlaylistHandler(request, h) {
    try {
      this._validator.validatePostPlaylistSongPayload(request.payload);

      const { id: playlistId } = request.params;
      const { songId } = request.payload;
      const { id: userId } = request.auth.credentials;

      // PERBAIKAN UTAMA: Menggunakan verifyPlaylistAccess (Owner ATAU Collaborator)
      await this._service.verifyPlaylistAccess(playlistId, userId); 
      await this._service.addSongToPlaylist({ playlistId, songId, userId }); 

      return h.response({
        status: 'success',
        message: 'Lagu berhasil ditambahkan ke playlist',
      }).code(201);
    } catch (error) {
      // PERBAIKAN: Error handling 404/403/400 (tetap dipertahankan karena sudah benar)
      if (error instanceof NotFoundError || error.code === '23503') {
        return h.response({ status: 'fail', message: error.message || 'Playlist/Lagu tidak ditemukan' }).code(404);
      }
      if (error instanceof AuthorizationError) {
        return h.response({ status: 'fail', message: error.message }).code(403);
      }
      if (error instanceof InvariantError) {
        return h.response({ status: 'fail', message: error.message }).code(400);
      }
      return h.response({ status: 'error', message: 'Maaf, terjadi kegagalan pada server kami.' }).code(500);
    }
  }

  // ------------------ GET /playlists/{id}/songs ------------------
  async getSongsInPlaylistHandler(request) {
    const { id: playlistId } = request.params;
    const { id: userId } = request.auth.credentials;

    // PERBAIKAN UTAMA: Menggunakan verifyPlaylistAccess (Owner ATAU Collaborator)
    await this._service.verifyPlaylistAccess(playlistId, userId); 

    const playlist = await this._service.getSongsInPlaylist(playlistId);

    return {
      status: 'success',
      data: { playlist },
    };
  }

  // ------------------ DELETE /playlists/{id}/songs ------------------
  async deleteSongFromPlaylistHandler(request, h) {
    try {
      this._validator.validatePostPlaylistSongPayload(request.payload);

      const { id: playlistId } = request.params;
      const { songId } = request.payload;
      const { id: userId } = request.auth.credentials;

      // PERBAIKAN UTAMA: Menggunakan verifyPlaylistAccess (Owner ATAU Collaborator)
      await this._service.verifyPlaylistAccess(playlistId, userId); 
      await this._service.deleteSongFromPlaylist(playlistId, songId, userId);

      return {
        status: 'success',
        message: 'Lagu berhasil dihapus dari playlist',
      };
    } catch (error) {
      if (error instanceof NotFoundError) {
        return h.response({ status: 'fail', message: error.message }).code(404);
      }
      if (error instanceof AuthorizationError) {
        return h.response({ status: 'fail', message: error.message }).code(403);
      }
      if (error instanceof InvariantError) {
        return h.response({ status: 'fail', message: error.message }).code(400);
      }
      return h.response({ status: 'error', message: 'Maaf, terjadi kegagalan pada server kami.' }).code(500);
    }
  }
}

module.exports = PlaylistsHandler;