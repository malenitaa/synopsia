# Notice

The files in this folder are transformations of the MovieLens 32M dataset of GroupLens Research.
They hold aggregates only, no person and no single rating:

- `reference.json`: per film, a general score and a spread; for all of it, a few totals,
  the most rated films, the settings of the taste profile and of where the compatibility of a
  pair starts, and the compatibility at each percentile of a sample of pairs.
- `similar.json`, written by `npm run similar`: for each of the most rated films, the
  films people rate the same way, how many people rated both and what share of them agreed.
- `rarity.json`, written by `npm run rarity`: for each director and cast member, how
  many people rated three or more of their films above their own mean, when 20 people or more
  did.

They are distributed under the license conditions of that dataset, copied below from its
README, and not under the license of the synopsia source code. They ship with the app
compressed, as `.json.gz`. synopsia uses them for no commercial purpose. Neither the
University of Minnesota nor the GroupLens Research Group endorses synopsia.

F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets: History and Context. ACM Transactions on Interactive Intelligent Systems (TiiS) 5, 4: 19:1–19:19. https://doi.org/10.1145/2827872

## From the README of the dataset

Usage License
=============

Neither the University of Minnesota nor any of the researchers involved can guarantee the correctness of the data, its suitability for any particular purpose, or the validity of results based on the use of the data set. The data set may be used for any research purposes under the following conditions:

* The user may not state or imply any endorsement from the University of Minnesota or the GroupLens Research Group.
* The user must acknowledge the use of the data set in publications resulting from the use of the data set (see below for citation information).
* The user may redistribute the data set, including transformations, so long as it is distributed under these same license conditions.
* The user may not use this information for any commercial or revenue-bearing purposes without first obtaining permission from a faculty member of the GroupLens Research Project at the University of Minnesota.
* The executable software scripts are provided "as is" without warranty of any kind, either expressed or implied, including, but not limited to, the implied warranties of merchantability and fitness for a particular purpose. The entire risk as to the quality and performance of them is with you. Should the program prove defective, you assume the cost of all necessary servicing, repair or correction.

In no event shall the University of Minnesota, its affiliates or employees be liable to you for any damages arising out of the use or inability to use these programs (including but not limited to loss of data or data being rendered inaccurate).

If you have any further questions or comments, please email <grouplens-info@umn.edu>


Citation
========

To acknowledge use of the dataset in publications, please cite the following paper:

> F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets: History and Context. ACM Transactions on Interactive Intelligent Systems (TiiS) 5, 4: 19:1–19:19. <https://doi.org/10.1145/2827872>
