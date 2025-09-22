document.addEventListener('DOMContentLoaded', () => {
    fetchBestMovie();
    fetchTopRatedMovies();
    fetchMoviesByCategory('Action', 'action');
    fetchMoviesByCategory('Comedy', 'comedie');
    fetchMoviesByCategory('Drama', 'drame');
    fetchAndFillCategories();

    // For the dropdown in "Autre catégories"
    const select = document.getElementById('choix-categorie');
    if (select) {
        select.addEventListener('change', (event) => {
        fetchMoviesByCategory(event.target.value, 'autres-categories');
    });
}
});
function fetchAndFillCategories() {
   fetch('http://localhost:8000/api/v1/genres/')
   .then(response=>response.json())
   .then(data => {
    const select = document.getElementById('choix-categorie');
    select.innerHTML = ''; //clear old options
    data.results.forEach(genre => {
        const option = document.createElement('option');
        option.value = genre.name;
        option.textContent = genre.name;
        select.appendChild(option);
    });
   if (data.next) {
                fetchNextCategories(data.next, select);
            }
        });
}

function fetchNextCategories(url, select) {
    fetch(url)
        .then(response => response.json())
        .then(data => {
            data.results.forEach(genre => {
                const option = document.createElement('option');
                option.value = genre.name;
                option.textContent = genre.name;
                select.appendChild(option);
            });
            if (data.next) {
                fetchNextCategories(data.next, select);
            }
        });
}
// Fetch and display the best movie
function fetchBestMovie() {
    fetch('http://localhost:8000/api/v1/titles/?sort_by=-imdb_score')
        .then(response => response.json())
        .then(data => {
            const bestMovie = data.results[0];
            displayBestMovie(bestMovie);
        })
        .catch(error => console.error('Erreur lors du chargement du meilleur film:', error));
}

function displayBestMovie(movie) {
    const section = document.getElementById('meilleur-film');
    section.innerHTML = `
        <h2>Meilleur Film</h2>
        <img src="${movie.image_url}" alt="Affiche du meilleur film">
        <h3>${movie.title}</h3>
        <button id="best-details-btn" data-id="${movie.id}">Détails</button>
        <p>${movie.description ? movie.description : ""}</p>
    `;

    // Add event listener to the "Détails" button
    const btn = document.getElementById('best-details-btn');
    if (btn) {
        btn.addEventListener('click', function(e) {
            
            e.stopPropagation();
            const movieId = this.getAttribute('data-id');
            fetch(`http://localhost:8000/api/v1/titles/${movieId}/`)
                .then(response => {
            if (!response.ok) {
                // If 404 or other error, show a message in the modal
                document.getElementById('modal').style.display = 'flex';
                document.getElementById('modal-body').innerHTML = `
                    <p style="color:red; font-weight:bold;">Erreur 404 : Impossible d’afficher les détails du film.<br>
                    Ce film n’existe pas ou a été supprimé de la base de données.</p>
                `;
                throw new Error('Film non trouvé');
            }
            return response.json();
        })
                .then(movie => {
                    document.getElementById('modal').style.display = 'flex';
                    document.getElementById('modal-body').innerHTML = `
                        <img src="${movie.image_url}" alt="Affiche du film">
                        <h3>${movie.title}</h3>
                        <p>${movie.description || "Aucune description disponible."}</p>
                        <p><strong>Genres:</strong> ${movie.genres}</p>
                        <p><strong>Date de sortie:</strong> ${movie.date_published}</p>
                        <p><strong>Classification:</strong> ${movie.rated}</p>
                        <p><strong>Score IMDB:</strong> ${movie.imdb_score}</p>
                        <p><strong>Réalisateurs:</strong> ${movie.directors}</p>
                        <p><strong>Acteurs:</strong> ${movie.actors}</p>
                        <p><strong>Durée:</strong> ${movie.duration} min</p>
                        <p><strong>Pays:</strong> ${movie.countries}</p>
                    `;
                })
                .catch(error => {
            // Optionally log the error in the console
            console.error(error);
        });
    });
    }
}

// Fetch and display top-rated movies (excluding the best movie)
function fetchTopRatedMovies() {
    fetch('http://localhost:8000/api/v1/titles/?sort_by=-imdb_score&page_size=7')
        .then(response => response.json())
        .then(data => {
            const movies = data.results.slice(1, 7);
            displayMovies(movies, 'films-mieux-notes');
        })
        .catch(error => console.error('Erreur lors du chargement des films les mieux notés:', error));
}

// Fetch and display movies by category
function fetchMoviesByCategory(category, sectionID) {
    fetch(`http://localhost:8000/api/v1/titles/?genre=${category}&sort_by=-imdb_score&page_size=6`)
        .then(response => response.json())
        .then(data => {
            
            displayMovies(data.results, sectionID);
        })
        .catch(error => console.error(`Erreur lors du chargement des films de la catégorie ${category}:`, error));
}

// Display movies in a section (with defensive checks)
function displayMovies(movies, sectionID) {
    const section = document.getElementById(sectionID);
    if (!section) {
        console.error(`Section with ID "${sectionID}" not found in HTML.`);
        return;
    }
    const list = section.querySelector('.liste-films');
    if (!list) {
        console.error(`No .liste-films div found in section "${sectionID}".`);
        return;
    }
    list.innerHTML = '';
    movies.forEach(movie => {
        const article = document.createElement('article');
        article.innerHTML = `
            <img src="${movie.image_url}" alt="Affiche du film ${movie.title}">
            <h4>${movie.title}</h4>
            <button class="details-btn" data-id="${movie.id}">Détails</button>
        `;
        list.appendChild(article);
    });
    
    const voirPlusBtn = section.querySelector('.voir-plus');
    if (voirPlusBtn) {
        voirPlusBtn.onclick = function() {
            const isShowingAll = voirPlusBtn.textContent === "Voir moins";
            updateVisibleMovies(list, !isShowingAll);
            voirPlusBtn.textContent = isShowingAll ? "Voir plus" : "Voir moins";
        };
    }
    updateVisibleMovies(list,false);
}
function getVisibleCount() {
    const width = window.innerWidth;
    if (width < 600) return 2;      // Mobile
    if (width < 1200) return 4;     // Tablet
    return 6;                       // Desktop
}

function updateVisibleMovies(list, showAll = false) {
    const articles = list.querySelectorAll('article');
    const visibleCount = showAll ? articles.length : getVisibleCount();
    articles.forEach((article, i) => {
        if (i < visibleCount) {
            article.classList.remove('film-cache');
        } else {
            article.classList.add('film-cache');
        }
    });
}

function openDetailsModal(movie) {
  document.getElementById('modal').style.display = 'flex';
  document.getElementById('modal-body').innerHTML = `
    <img src="${movie.image_url}" alt="Affiche du film">
    <h3>${movie.title}</h3>
    <p>${movie.description || "Aucune description disponible."}</p>
    <p><strong>Genres:</strong> ${movie.genres}</p>
    <p><strong>Date de sortie:</strong> ${movie.date_published}</p>
    <p><strong>Classification:</strong> ${movie.rated}</p>
    <p><strong>Score IMDB:</strong> ${movie.imdb_score}</p>
    <p><strong>Réalisateurs:</strong> ${movie.directors}</p>
    <p><strong>Acteurs:</strong> ${movie.actors}</p>
    <p><strong>Durée:</strong> ${movie.duration} min</p>
    <p><strong>Pays:</strong> ${movie.countries}</p>
  `;
}


document.body.addEventListener('click', function(e){
    
    if (e.target.matches('.close, .modal')) {
        document.getElementById('modal').style.display = 'none';
    }
});
const API = 'http://localhost:8000/api/v1';

async function safeGet(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${url}`);
  return res.json();
}

// Délégation d'événement pour tous les boutons "Détails"
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('.details-btn');
  if (!btn) return;

  const id = btn.dataset.id;
  if (!id) return console.warn('Bouton Détails sans data-id');

  try {
    const details = await safeGet(`${API}/titles/${id}`);
    openDetailsModal(details); // Ta fonction pour afficher la modale
  } catch (err) {
    document.getElementById('modal').style.display = 'flex';
    document.getElementById('modal-body').innerHTML = `
      <p style="color:red; font-weight:bold;">
        Erreur 404 : Impossible d’afficher les détails du film.<br>
        Ce film n’existe pas ou a été supprimé de la base de données.
      </p>
    `;
    console.error(err);
  }
});