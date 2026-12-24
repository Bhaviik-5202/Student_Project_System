/**
 * Account Deletion Controller
 * Exposes authenticated self-service, unauthenticated public web,
 * and Admin review/confirmation endpoints.
 */
const accountDeletionService = require('../services/accountDeletion.service');
const sendResponse = require('../utils/response');

exports.getMyStatus = async (req, res) => {
  try {
    const result = await accountDeletionService.getMyDeletionStatus(req.user.id);
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.createMyRequest = async (req, res) => {
  try {
    const { password, confirmationText, reason, reasonCategory, source } = req.body || {};
    const result = await accountDeletionService.requestAuthenticatedDeletion({
      userId: req.user.id,
      password,
      confirmationText,
      reason,
      reasonCategory,
      source: source || 'in_app',
      ip: req.ip || '127.0.0.1',
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.cancelMyRequest = async (req, res) => {
  try {
    const result = await accountDeletionService.cancelMyDeletionRequest({
      userId: req.user.id,
      ip: req.ip || '127.0.0.1',
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.sendPublicOtp = async (req, res) => {
  try {
    const result = await accountDeletionService.sendPublicDeletionOtp({
      email: req.body?.email,
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.submitPublicRequest = async (req, res) => {
  try {
    const { email, password, otp, confirmationText, reason } = req.body || {};
    const result = await accountDeletionService.submitPublicDeletion({
      email,
      password,
      otp,
      confirmationText,
      reason,
      ip: req.ip || '127.0.0.1',
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.checkPublicStatus = async (req, res) => {
  try {
    const { email, password, otp } = req.body || {};
    const result = await accountDeletionService.checkPublicDeletionStatus({
      email,
      password,
      otp,
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.cancelPublicRequest = async (req, res) => {
  try {
    const { email, password, otp } = req.body || {};
    const result = await accountDeletionService.cancelPublicDeletion({
      email,
      password,
      otp,
      ip: req.ip || '127.0.0.1',
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.listAdminRequests = async (req, res) => {
  try {
    const result = await accountDeletionService.listAdminDeletionRequests({
      status: req.query?.status,
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.confirmAdminRequest = async (req, res) => {
  try {
    const result = await accountDeletionService.confirmAdminDeletion({
      requestId: req.params.id,
      adminId: req.user.id,
      adminNotes: req.body?.adminNotes || '',
      ip: req.ip || '127.0.0.1',
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};

exports.rejectAdminRequest = async (req, res) => {
  try {
    const result = await accountDeletionService.rejectAdminDeletion({
      requestId: req.params.id,
      adminId: req.user.id,
      adminNotes: req.body?.adminNotes || '',
      ip: req.ip || '127.0.0.1',
    });
    return sendResponse(
      res,
      {
        success: !result.error,
        message: result.message,
        data: result.data,
        error: result.error ? result.message : null,
      },
      result.statusCode
    );
  } catch (error) {
    return sendResponse(
      res,
      { success: false, message: 'Internal server error', error: error.message },
      500
    );
  }
};
