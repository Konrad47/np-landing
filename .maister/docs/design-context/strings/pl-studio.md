# Studio switches (pl)

Source: `src/content/model.ts` (the content model the Sanity Studio schema is built from). Labels and
hints as the Studio shows them. Every switch takes effect after "Opublikuj zmiany na stronie".
Shared hint ending: "Linki do ukrytej części w tekstach stają się zwykłym tekstem. Zmiana działa po „Opublikuj zmiany na stronie”."

| Document (Studio) | Switch | Missing = | Hint (start) |
|---|---|---|---|
| Cytat | Cytat na stronie | on | Wyłączony cytat znika ze strony głównej. |
| O mnie | O mnie na stronie | on | Wyłączona sekcja znika ze strony głównej i z menu, a razem z nią sekcja Liczby. |
| Jak pomagam | Jak pomagam na stronie | on | Wyłączona sekcja znika ze strony głównej i z menu. |
| Diagnoza ADHD | Diagnoza ADHD na stronie | on | Wyłączona sekcja znika ze strony głównej i z menu. |
| Opinie – nagłówek | Opinie na stronie | on | Wyłączona sekcja znika ze strony głównej i z menu. |
| FAQ – nagłówek | FAQ na stronie | on | Wyłączona sekcja znika ze strony głównej i z menu. |
| Terminy | Terminy na stronie | on | Wyłączona sekcja znika ze strony głównej razem z kalendarzem rezerwacji, a przyciski „Umów wizytę” prowadzą wtedy do sekcji Kontakt. |
| Kalendarz rezerwacji | Kalendarz na stronie | (required) | Włącz dopiero po włączeniu regulaminu i wklejeniu linku. |
| Kontakt | Formularz kontaktowy na stronie | off | Formularz działa dopiero po podłączeniu domeny i kluczy (docs/hand-over.md § 6). Do tego czasu strona pokazuje kartę „Zadzwoń lub napisz”. |
| Dla pacjenta | Dla pacjenta na stronie | on | Wyłączona strona znika z menu, ze stopki i z mapy strony, a jej adres pokazuje stronę 404. |
| Artykuły – strona | Artykuły na stronie | on | Wyłączona strona Artykuły znika z menu, ze stopki i z mapy strony. Znikają też wszystkie artykuły i najnowsze artykuły na stronie głównej. |
| Artykuły – strona | Najnowsze artykuły na stronie głównej | on | Trzy najnowsze artykuły pod nagłówkiem poniżej. Wyłączone znikają ze strony głównej, a strona Artykuły zostaje. |
| Regulamin | Regulamin na stronie | (required) | Włącz dopiero po akceptacji tekstu przez prawnika i uzupełnieniu danych firmy. |

Validation message: "Kalendarz można włączyć dopiero, gdy regulamin jest włączony (Regulamin › Regulamin na stronie)."

Field labels used across documents: Nadtytuł ("Mały napis nad nagłówkiem.") · Nagłówek ("Zaznacz słowa i wybierz „Akcent”, aby je wyróżnić.") · Opis zdjęcia ("Dla osób, które nie widzą zdjęcia.").

The Studio itself is Sanity's UI (studio/), not drawn in this pack.
