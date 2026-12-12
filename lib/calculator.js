function calculate(input) {
    const { episodes, episodeLength, hoursPerDay, startDate } = input;
    const totalMinutes = episodes * episodeLength;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const days = Math.ceil(totalMinutes / (hoursPerDay * 60));
    const finishDate = new Date(startDate + "T00:00:00Z");
    finishDate.setUTCDate(finishDate.getUTCDate() + days - 1);
    const category = days <= 2 ? "weekend" : days <= 7 ? "week" : "long run";
    return {
        totalMinutes,
        hours,
        minutes,
        days,
        finishDate: finishDate.toISOString().split("T")[0],
        category
    };
}

module.exports = { calculate };
