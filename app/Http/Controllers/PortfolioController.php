<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\View\View;

class PortfolioController extends Controller
{
    public function __invoke(): View
    {
        $projects = collect(config('portfolio.projects', []))
            ->values()
            ->map(function (array $project, int $index) {
                $path = $project['image'] ?? null;
                $fullPath = $path ? public_path($path) : null;
                $hasImage = $fullPath && is_file($fullPath);

                return [
                    'number' => str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT),
                    'title' => $project['title'],
                    'year' => $project['year'],
                    'stack' => $project['stack'],
                    'description' => $project['description'],
                    'image' => $hasImage ? asset($path).'?v='.filemtime($fullPath) : null,
                ];
            });

        return view('portfolio', [
            'owner' => config('portfolio.owner'),
            'contact' => config('portfolio.contact'),
            'projects' => $projects,
            'total' => str_pad((string) $projects->count(), 2, '0', STR_PAD_LEFT),
        ]);
    }
}
