<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\View\View;

class PortfolioController extends Controller
{
    public function __invoke(): View
    {
        $projects = collect(config('portfolio.projects', []))
            ->values()
            ->map(fn (array $project, int $index): array => $this->formatProject($project, $index));

        return view('portfolio', [
            'owner' => config('portfolio.owner'),
            'contact' => config('portfolio.contact'),
            'projects' => $projects,
            'total' => $this->padNumber($projects->count()),
        ]);
    }

    /**
     * Prepare one project item for the view and append a file-time cache buster
     * whenever its screenshot exists under public/.
     */
    private function formatProject(array $project, int $index): array
    {
        $path = $project['image'] ?? null;
        $fullPath = $path ? public_path($path) : null;
        $hasImage = $fullPath && is_file($fullPath);

        return [
            'number' => $this->padNumber($index + 1),
            'title' => $project['title'],
            'year' => $project['year'],
            'stack' => $project['stack'],
            'description' => $project['description'],
            'image' => $hasImage ? asset($path).'?v='.filemtime($fullPath) : null,
        ];
    }

    private function padNumber(int $value): string
    {
        return str_pad((string) $value, 2, '0', STR_PAD_LEFT);
    }
}
