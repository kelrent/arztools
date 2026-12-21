function getSort({ target }) {
    const order = (target.dataset.order = -(target.dataset.order || -1));
    const thList = Array.from(target.parentNode.cells);
    const index = thList.indexOf(target);
    const tablesBodies = Array.from(target.closest("table").tBodies);

    const comparator = (a, b) => {
        const aVal = a.children[index].textContent;
        const bVal = b.children[index].textContent;

        const dateA = parseDate(aVal);
        const dateB = parseDate(bVal);

        if (dateA && dateB) {
            return order * (dateA - dateB);
        }

        const collator = new Intl.Collator(["en", "ru"], { numeric: true });
        return order * collator.compare(aVal, bVal);
    };

    tablesBodies.forEach(tBody => {
        tBody.append(...Array.from(tBody.rows).sort(comparator));
    });
    
    thList.forEach(th => th.classList.toggle("sorted", th === target));
}

function parseDate(dateString) {
    const parts = dateString.split(".");
    if (parts.length === 3) {
        const [day, month, year] = parts.map(Number);
        if (day > 0 && month > 0 && month <= 12 && year > 0) {
            return new Date(year, month - 1, day);
        }
    }
    return null;
}