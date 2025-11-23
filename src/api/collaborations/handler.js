
const InvariantError = require('../../exceptions/InvariantError');
const NotFoundError = require('../../exceptions/NotFoundError');
const AuthorizationError = require('../../exceptions/AuthorizationError'); 

class CollaborationsHandler {
  constructor(service, validator, playlistsService) {
    this._service = service;
    this._validator = validator;
    this._playlistsService = playlistsService;

    this.postCollaborationHandler = this.postCollaborationHandler.bind(this);
    this.deleteCollaborationHandler = this.deleteCollaborationHandler.bind(this);
  }
  async postCollaborationHandler(request, h) {
    try {
      this._validator.validateCollaborationPayload(request.payload);
      const { playlistId, userId } = request.payload;
      const { id: senderId } = request.auth.credentials;
      await this._playlistsService.verifyPlaylistOwner(playlistId, senderId);
      const collaborationId = await this._service.addCollaboration(playlistId, userId);

      const response = h.response({
        status: 'success',
        message: 'Kolaborasi berhasil ditambahkan',
        data: { collaborationId },
      });
      response.code(201);
      return response;

    } catch (error) {
      if (error instanceof AuthorizationError) {
        return h.response({ status: 'fail', message: error.message }).code(403);
      }
      if (error instanceof NotFoundError) {
        return h.response({ status: 'fail', message: error.message }).code(404);
      }
      if (error instanceof InvariantError) {
        return h.response({ status: 'fail', message: error.message }).code(400);
      }
      
      console.error(error);
      return h.response({ status: 'error', message: 'Maaf, terjadi kegagalan pada server kami.' }).code(500);
    }
  }
  async deleteCollaborationHandler(request, h) {
    try {
      this._validator.validateCollaborationPayload(request.payload);
      const { playlistId, userId } = request.payload;
      const { id: senderId } = request.auth.credentials;
      await this._playlistsService.verifyPlaylistOwner(playlistId, senderId);
      await this._service.deleteCollaboration(playlistId, userId);

      return {
        status: 'success',
        message: 'Kolaborasi berhasil dihapus',
      };

    } catch (error) {
      if (error instanceof AuthorizationError) {
        return h.response({ status: 'fail', message: error.message }).code(403);
      }
      if (error instanceof NotFoundError || error instanceof InvariantError) {
        return h.response({ status: 'fail', message: error.message }).code(404);
      }
      console.error(error);
      return h.response({ status: 'error', message: 'Maaf, terjadi kegagalan pada server kami.' }).code(500);
    }
  }
}

module.exports = CollaborationsHandler;