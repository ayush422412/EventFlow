import {
  createWebhookEndpoint,
  getProjectWebhookEndpoints,
  updateWebhookEndpoint,
  toggleWebhookEndpoint,
  deleteWebhookEndpoint,
} from "../services/webhookEndpoint.service.js";

function endpointContext(req) {
  return {
    userId: req.user._id,
    projectId: req.params.projectId,
    endpointId: req.params.endpointId,
  };
}

export const createWebhookEndpointController = async (req, res, next) => {
  try {
    const { name, url, subscribedEvents } = req.body ?? {};
    const data = await createWebhookEndpoint({ ...endpointContext(req), name, url, subscribedEvents });

    res.set("Cache-Control", "no-store");
    return res.status(201).json({
      success: true,
      message: "Webhook endpoint created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getProjectWebhookEndpointsController = async (req, res, next) => {
  try {
    const data = await getProjectWebhookEndpoints(endpointContext(req));
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const updateWebhookEndpointController = async (req, res, next) => {
  try {
    const { name, url, subscribedEvents } = req.body ?? {};
    const data = await updateWebhookEndpoint({ ...endpointContext(req), name, url, subscribedEvents });
    return res.status(200).json({
      success: true,
      message: "Webhook endpoint updated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleWebhookEndpointController = async (req, res, next) => {
  try {
    const data = await toggleWebhookEndpoint({
      ...endpointContext(req),
      isActive: req.body?.isActive,
    });
    return res.status(200).json({
      success: true,
      message: data.isActive ? "Webhook endpoint activated" : "Webhook endpoint deactivated",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteWebhookEndpointController = async (req, res, next) => {
  try {
    const data = await deleteWebhookEndpoint(endpointContext(req));
    return res.status(200).json({
      success: true,
      message: "Webhook endpoint deleted successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};
