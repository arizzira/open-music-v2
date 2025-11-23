
const NotFoundError = require('../../exceptions/NotFoundError');
const AuthorizationError = require('../../exceptions/AuthorizationError');

class ActivitiesHandler {
  constructor(playlistsService, activitiesService) {
    this._playlistsService = playlistsService;
    this._activitiesService = activitiesService;

    this.getPlaylistActivitiesHandler = this.getPlaylistActivitiesHandler.bind(this);
  }

  async getPlaylistActivitiesHandler(request, h) {
    try {
      const { id: playlistId } = request.params;
      const { id: userId } = request.auth.credentials;
      await this._playlistsService.verifyPlaylistAccess(playlistId, userId);
      const activities = await this._activitiesService.getPlaylistActivities(playlistId);

      return {
        status: 'success',
        data: {
          playlistId,
          activities,
        },
      };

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
}

module.exports = ActivitiesHandler;