"""What the fits of single buildings print: the error of every pick in every photograph."""
import numpy as np

from seattle.viewfinder import project


def misses(letter, points, picks):
    """Pixels from each pick to the same point of the model."""
    return project(letter, [points[name] for name in picks])-np.array(list(picks.values()))


def report(picks, residuals):
    """`picks` are by photograph and `residuals` takes the letter of one."""
    for letter, marks in picks.items():
        errors = residuals(letter)
        print(letter, np.sqrt(np.mean(np.sum(errors**2, axis=1))))
        for name, delta in zip(marks, errors):
            print(name, delta.round(2))
