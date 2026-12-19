
import Counter from "../modules/menu/counter.model.js";

export const initializeSequenceCounter = async (
  sequenceName,
  Model,
  fieldName,
  session = null
) => {
  const query = Model.findOne()
    .sort({ [fieldName]: -1 })
    .select(fieldName);

  if (session) {
    query.session(session);
  }

  const highestRecord = await query.lean();
  const highestId = Number(highestRecord?.[fieldName] ?? 0);

  if (!Number.isSafeInteger(highestId) || highestId < 0) {
    throw new Error(
      `Invalid maximum value for sequence ${sequenceName}`
    );
  }

  const options = { upsert: true };

  if (session) {
    options.session = session;
  }

  await Counter.updateOne(
    { _id: sequenceName },
    { $max: { sequence_value: highestId } },
    options
  );
};

export const getNextSequence = async (
  sequenceName,
  session = null
) => {
  const options = {
    upsert: true,
    returnDocument: "after",
  };

  if (session) {
    options.session = session;
  }

  const counter = await Counter.findOneAndUpdate(
    { _id: sequenceName },
    { $inc: { sequence_value: 1 } },
    options
  ).lean();

  if (
    !counter ||
    !Number.isInteger(counter.sequence_value)
  ) {
    throw new Error(
      `Failed to generate sequence for ${sequenceName}`
    );
  }

  return counter.sequence_value;
};

