const assessmentService = require('./service');

async function create(req, res, next) {
  try {
    const assessment = await assessmentService.createAssessment(req.user.id, req.body);
    return res.status(200).json({
      success: true,
      data: assessment,
    });
  } catch (error) {
    return next(error);
  }
}

async function list(req, res, next) {
  try {
    const result = await assessmentService.listAssessments(req.user.id, req.query);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

async function getById(req, res, next) {
  try {
    const assessment = await assessmentService.getAssessmentById(req.user.id, req.params.id);
    return res.status(200).json({
      success: true,
      data: assessment,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { create, list, getById };
