
import Counter from "../modules/menu/counter.model.js";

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

