/**
 * GF Live Search - Script
 *
 * Logique de recherche en temps réel pour la liste des formulaires Gravity Forms.
 * Offre un filtrage instantané sans rechargement de page avec tolérance aux accents.
 */

(function() {
	'use strict';

	// Attendre que le DOM soit complètement chargé
	document.addEventListener('DOMContentLoaded', function() {
		// 1. Recherche des éléments de structure clés de la table
		const table = document.querySelector('table.wp-list-table, #forms_form, .gform-list-table');
		if (!table) {
			return; // Pas sur la page attendue ou structure non reconnue
		}

		// Sélectionner toutes les lignes de formulaire valides du tableau
		// On exclut les lignes d'absence de données existantes et les lignes de résumé s'il y en a
		const rows = Array.from(table.querySelectorAll('tbody tr:not(.no-items)'));
		if (rows.length === 0) {
			return; // Aucun formulaire à filtrer
		}

		// Obtenir les chaînes traduites injectées par PHP
		const l10n = window.gfLiveSearchL10n || {
			placeholder: 'Rechercher un formulaire...',
			no_results: 'Aucun formulaire trouvé.',
			found_one: '1 formulaire trouvé',
			found_multi: '%s formulaires trouvés',
			clear_search: 'Effacer la recherche'
		};

		// 2. Construction de l'interface utilisateur de recherche
		const wrapper = document.createElement('div');
		wrapper.className = 'gf-live-search-wrapper';

		const leftDiv = document.createElement('div');
		leftDiv.className = 'gf-live-search-left';

		const searchBox = document.createElement('div');
		searchBox.className = 'gfls-search-box-container';

		const input = document.createElement('input');
		input.type = 'search';
		input.className = 'gfls-search-input';
		input.placeholder = l10n.placeholder;
		input.setAttribute('aria-label', l10n.placeholder);

		const searchIcon = document.createElement('span');
		searchIcon.className = 'gfls-search-icon dashicons dashicons-search';

		const clearBtn = document.createElement('button');
		clearBtn.type = 'button';
		clearBtn.className = 'gfls-clear-btn dashicons dashicons-no-alt';
		clearBtn.title = l10n.clear_search;

		const badge = document.createElement('span');
		badge.className = 'gfls-counter-badge';
		badge.style.display = 'none';

		// Assembler les éléments
		searchBox.appendChild(searchIcon);
		searchBox.appendChild(input);
		searchBox.appendChild(clearBtn);
		leftDiv.appendChild(searchBox);
		wrapper.appendChild(leftDiv);
		wrapper.appendChild(badge);

		// 3. Injection dans la page WordPress
		// On cherche à insérer la barre de recherche juste au-dessus des filtres de pagination (.tablenav.top)
		// Si non disponible, on l'insère directement avant le tableau.
		const tablenav = document.querySelector('.tablenav.top');
		const injectionPoint = tablenav || table;
		injectionPoint.parentNode.insertBefore(wrapper, injectionPoint);

		// 4. Logique de normalisation de texte (tolérance aux accents/diacritiques)
		const normalizeText = function(str) {
			if (!str) {
				return '';
			}
			return str
				.toString()
				.normalize('NFD') // Sépare les accents de leurs lettres de base
				.replace(/[\u0300-\u036f]/g, '') // Supprime les diacritiques
				.toLowerCase()
				.trim();
		};

		// 5. Fonction de filtrage en temps réel
		const filterTable = function() {
			const query = normalizeText(input.value);

			// Gérer la visibilité du bouton d'effacement et du badge
			if (query.length > 0) {
				clearBtn.classList.add('is-visible');
				badge.style.display = 'inline-flex';
			} else {
				clearBtn.classList.remove('is-visible');
				badge.style.display = 'none';
			}

			let visibleCount = 0;

			// Parcourir et filtrer les lignes
			rows.forEach(function(row) {
				// Cible prioritairement le titre et l'ID du formulaire
				const titleCell = row.querySelector('.column-title, .column-form_title, td:nth-child(2)');
				const idCell = row.querySelector('.column-id, td.column-form_id, td:last-child');

				let searchContent = '';

				if (titleCell) {
					// Extraire le texte du titre (parfois dans un lien principal)
					const titleLink = titleCell.querySelector('a.row-title, a');
					searchContent += ' ' + (titleLink ? titleLink.textContent : titleCell.textContent);
				}

				if (idCell) {
					searchContent += ' ' + idCell.textContent;
				}

				// Fallback : recherche sur toute la ligne si les colonnes clés ne sont pas détectées
				if (!titleCell && !idCell) {
					searchContent = row.textContent;
				}

				const normalizedContent = normalizeText(searchContent);
				const isMatch = normalizedContent.includes(query);

				if (isMatch) {
					row.classList.remove('gf-live-search-hidden');
					visibleCount++;
				} else {
					row.classList.add('gf-live-search-hidden');
				}
			});

			// Gestion de la ligne "Aucun résultat" dans le tableau
			let noResultsRow = table.querySelector('.gfls-no-results-row');

			if (visibleCount === 0 && query.length > 0) {
				if (!noResultsRow) {
					noResultsRow = document.createElement('tr');
					noResultsRow.className = 'gfls-no-results-row';

					const td = document.createElement('td');
					// Récupérer le nombre de colonnes dynamique du tableau
					const headerCols = table.querySelectorAll('thead th, thead td').length;
					td.colSpan = headerCols || 7;
					td.className = 'gfls-no-results-content';

					const noResultsIcon = document.createElement('span');
					noResultsIcon.className = 'dashicons dashicons-search';

					const noResultsText = document.createElement('span');
					noResultsText.className = 'gfls-no-results-text';
					noResultsText.textContent = l10n.no_results;

					td.appendChild(noResultsIcon);
					td.appendChild(noResultsText);
					noResultsRow.appendChild(td);

					const tbody = table.querySelector('tbody');
					if (tbody) {
						tbody.appendChild(noResultsRow);
					}
				} else {
					noResultsRow.style.display = '';
				}

				// Mettre à jour le badge avec une alerte
				badge.className = 'gfls-counter-badge status-empty';
				badge.textContent = l10n.no_results;
			} else {
				// Cacher la ligne d'absence de résultats
				if (noResultsRow) {
					noResultsRow.style.display = 'none';
				}

				// Mettre à jour le badge de succès
				if (query.length > 0) {
					badge.className = 'gfls-counter-badge status-found';
					if (visibleCount === 1) {
						badge.textContent = l10n.found_one;
					} else {
						badge.textContent = l10n.found_multi.replace('%s', visibleCount);
					}
				}
			}
		};

		// 6. Enregistrement des Écouteurs d'Événements
		input.addEventListener('input', filterTable);

		// Touche Échap pour réinitialiser
		input.addEventListener('keydown', function(e) {
			if (e.key === 'Escape') {
				input.value = '';
				input.blur();
				filterTable();
			}
		});

		// Clic sur le bouton d'effacement
		clearBtn.addEventListener('click', function() {
			input.value = '';
			input.focus();
			filterTable();
		});
	});
})();
