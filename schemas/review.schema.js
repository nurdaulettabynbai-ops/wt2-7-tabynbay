const reviewSchema = {
    author: { type: "string", required: true, min: 2, max: 80 },
    score: { type: "integer", required: true, min: 1, max: 10 },
    text: { type: "string", required: true, min: 1, max: 1000 }
};
module.exports = { reviewSchema };
