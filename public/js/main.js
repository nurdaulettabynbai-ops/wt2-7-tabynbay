document.querySelectorAll("form[data-confirm]").forEach(form => {
    form.addEventListener("submit", event => {
        if (!window.confirm(form.dataset.confirm)) event.preventDefault();
    });
});

const genres = document.querySelector("#genres");
if (genres) {
    function checkGenres() {
        const entries = [...new Set(genres.value.split(",").map(value => value.trim()).filter(Boolean))];
        genres.setCustomValidity(entries.length >= 1 && entries.length <= 10 && entries.every(value => value.length <= 50) ? "" : "Enter 1–10 genres, up to 50 characters each.");
    }
    genres.addEventListener("input", checkGenres);
}
