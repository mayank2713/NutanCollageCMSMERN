import Counter from "./counter.model.js";

export const getNextSequence = async (counterName) => {
  const counter = await Counter.findOneAndUpdate(
    { _id: counterName },
    { $inc: { sequence_value: 1 } },
    {
      new: true,
      upsert: true,
    }
  );

  return counter.sequence_value;
};