using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);

const string clientCorsPolicy = "ClientCorsPolicy";

builder.Services.AddCors(options =>
{
    options.AddPolicy(clientCorsPolicy, policy =>
    {
        policy
            .WithOrigins("http://localhost:5173", "https://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors(clientCorsPolicy);

var posts = StartupTeamFeedStore.CreateSeeded();

app.MapGet("/api/health", () => Results.Ok(new
{
    status = "ok",
    service = "StartupTeamPulse.Api",
    timestamp = DateTimeOffset.UtcNow
}));

app.MapGet("/api/feed", (string? channel, string? priority) =>
{
    var filteredPosts = posts
        .Values
        .Where(post =>
            (string.IsNullOrWhiteSpace(channel) || post.Channel.Equals(channel, StringComparison.OrdinalIgnoreCase)) &&
            (string.IsNullOrWhiteSpace(priority) || post.Priority.Equals(priority, StringComparison.OrdinalIgnoreCase)))
        .OrderByDescending(post => post.PostedAt)
        .ToArray();

    return Results.Ok(filteredPosts);
});

app.MapGet("/api/summary", () =>
{
    var allPosts = posts.Values.ToArray();

    var summary = new TeamPulseSummary(
        allPosts.Length,
        allPosts.Count(post => post.Priority is "High" or "Urgent"),
        allPosts.Count(post => post.Channel == "Blockers"),
        allPosts.GroupBy(post => post.Author)
            .Select(group => new TopContributor(group.Key, group.Count()))
            .OrderByDescending(contributor => contributor.PostCount)
            .ThenBy(contributor => contributor.Name)
            .Take(3)
            .ToArray()
    );

    return Results.Ok(summary);
});

app.MapPost("/api/posts", (CreatePostRequest request) =>
{
    var validationError = Validate(request);

    if (validationError is not null)
    {
        return Results.BadRequest(new { message = validationError });
    }

    var now = DateTimeOffset.UtcNow;
    var post = new TeamPost(
        Guid.NewGuid(),
        request.Author.Trim(),
        request.Role.Trim(),
        request.Channel.Trim(),
        request.Priority.Trim(),
        request.Message.Trim(),
        request.Project.Trim(),
        request.Mood.Trim(),
        now,
        request.Likes < 0 ? 0 : request.Likes,
        request.Replies < 0 ? 0 : request.Replies
    );

    posts[post.Id] = post;

    return Results.Created($"/api/posts/{post.Id}", post);
});

app.Run();

static string? Validate(CreatePostRequest request)
{
    if (string.IsNullOrWhiteSpace(request.Author))
    {
        return "Author is required.";
    }

    if (string.IsNullOrWhiteSpace(request.Role))
    {
        return "Role is required.";
    }

    if (string.IsNullOrWhiteSpace(request.Channel))
    {
        return "Channel is required.";
    }

    if (string.IsNullOrWhiteSpace(request.Priority))
    {
        return "Priority is required.";
    }

    if (string.IsNullOrWhiteSpace(request.Project))
    {
        return "Project is required.";
    }

    if (string.IsNullOrWhiteSpace(request.Mood))
    {
        return "Mood is required.";
    }

    if (string.IsNullOrWhiteSpace(request.Message) || request.Message.Trim().Length < 10)
    {
        return "Message must be at least 10 characters.";
    }

    return null;
}

static class StartupTeamFeedStore
{
    public static ConcurrentDictionary<Guid, TeamPost> CreateSeeded()
    {
        var seedPosts = new[]
        {
            new TeamPost(
                Guid.NewGuid(),
                "Maya Chen",
                "CEO",
                "Strategy",
                "High",
                "Closed the pilot with Northstar Health. We need a concise rollout checklist before tomorrow's onboarding call.",
                "Northstar Pilot",
                "Focused",
                DateTimeOffset.UtcNow.AddMinutes(-18),
                14,
                5
            ),
            new TeamPost(
                Guid.NewGuid(),
                "Arjun Rao",
                "Product Lead",
                "Shipping",
                "Normal",
                "Pushed the revised onboarding sequence to staging. Looking for quick feedback on the activation copy before I hand it to design.",
                "Onboarding v2",
                "Optimistic",
                DateTimeOffset.UtcNow.AddMinutes(-42),
                9,
                3
            ),
            new TeamPost(
                Guid.NewGuid(),
                "Sofia Martinez",
                "Engineering",
                "Blockers",
                "Urgent",
                "Auth token refresh is failing after 30 minutes in staging. I have a patch path, but I need someone from backend to pair for 20 minutes.",
                "Auth Reliability",
                "Stretched",
                DateTimeOffset.UtcNow.AddHours(-1),
                21,
                8
            ),
            new TeamPost(
                Guid.NewGuid(),
                "Nikhil Das",
                "Growth",
                "Wins",
                "High",
                "Weekly referral loop is up 18 percent since Friday. Biggest lift is coming from the founder update CTA we added after signup.",
                "Referral Engine",
                "Energized",
                DateTimeOffset.UtcNow.AddHours(-2),
                17,
                4
            ),
            new TeamPost(
                Guid.NewGuid(),
                "Elena Park",
                "Operations",
                "People",
                "Normal",
                "Friday demo day is now locked for 4 PM. Please post one screenshot and one sentence about your biggest shipped improvement by noon.",
                "Demo Day",
                "Calm",
                DateTimeOffset.UtcNow.AddHours(-3),
                12,
                6
            )
        };

        return new ConcurrentDictionary<Guid, TeamPost>(seedPosts.ToDictionary(post => post.Id));
    }
}

public sealed record TeamPost(
    Guid Id,
    string Author,
    string Role,
    string Channel,
    string Priority,
    string Message,
    string Project,
    string Mood,
    DateTimeOffset PostedAt,
    int Likes,
    int Replies
);

public sealed record CreatePostRequest(
    string Author,
    string Role,
    string Channel,
    string Priority,
    string Message,
    string Project,
    string Mood,
    int Likes = 0,
    int Replies = 0
);

public sealed record TeamPulseSummary(
    int TotalPosts,
    int CriticalUpdates,
    int ActiveBlockers,
    TopContributor[] TopContributors
);

public sealed record TopContributor(string Name, int PostCount);
