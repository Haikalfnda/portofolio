<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\View\View;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class PortfolioController extends Controller
{
    public function index(): View
    {
        $projects = $this->loadProjects();

        return view('portfolio', [
            'owner' => config('portfolio.owner'),
            'contact' => config('portfolio.contact'),
            'projects' => $projects,
            'total' => $this->padNumber($projects->count()),
        ]);
    }

    public function show(string $slug): View
    {
        $projects = $this->loadProjects();
        $activeIndex = $projects->search(fn (array $project): bool => $project['slug'] === $slug);

        abort_if($activeIndex === false, 404);

        return view('project-detail', [
            'owner' => config('portfolio.owner'),
            'project' => $projects[$activeIndex],
            'projects' => $projects,
            'activeIndex' => $activeIndex,
            'total' => $this->padNumber($projects->count()),
        ]);
    }

    /**
     * Load every configured project with normalized number, slug, detail URL,
     * and file-time cache-busted screenshot URL.
     */
    private function loadProjects(): Collection
    {
        return collect(config('portfolio.projects', []))
            ->values()
            ->map(fn (array $project, int $index): array => $this->formatProject($project, $index));
    }

    private function formatProject(array $project, int $index): array
    {
        $slug = $project['slug'] ?? Str::slug($project['title'] ?? 'proyek-'.($index + 1));
        $path = $project['image'] ?? null;
        $fullPath = $path ? public_path($path) : null;
        $hasImage = $fullPath && is_file($fullPath);

        return [
            'slug' => $slug,
            'number' => $this->padNumber($index + 1),
            'title' => $project['title'],
            'year' => $project['year'],
            'stack' => $project['stack'],
            'description' => $project['description'],
            'image' => $hasImage ? asset($path).'?v='.filemtime($fullPath) : null,
            'url' => route('projects.show', ['slug' => $slug]),
        ];
    }

    private function padNumber(int $value): string
    {
        return str_pad((string) $value, 2, '0', STR_PAD_LEFT);
    }
}
