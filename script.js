document.addEventListener('DOMContentLoaded', () => {
    const searchButton = document.getElementById('search-btn');
    const usernameInput = document.getElementById('user-input');
    const statsContainer = document.querySelector('.stats-container');
    const easyProgressCircle = document.querySelector('.easy-progress');
    const mediumProgressCircle = document.querySelector('.medium-progress');
    const hardProgressCircle = document.querySelector('.hard-progress');
    const totalLabel = document.getElementById('all-label');
    const totalProgressCircle = document.querySelector('.all-progress');
    const easyLabel = document.getElementById('easy-label');
    const mediumLabel = document.getElementById('medium-label');
    const hardLabel = document.getElementById('hard-label');
    const cardStatsContainer = document.querySelector('.stats-cards');
    const submissionsContainer = document.querySelector('.submissions-container'); // New container
    const loadingMessage = document.querySelector('.loading-message');

    const validateUsername = (username) => {
        if (username.trim() === '') {
            alert('Username should not be empty');
            return false;
        }
        return true;
    };

    async function fetchUserDetails(username) {
        try {
            searchButton.disabled = true;
            loadingMessage.style.display = "block";
            searchButton.style.display = "none";
            statsContainer.style.display = "none";

            const proxyUrl = 'https://leetcode-metrics-tracker-cors-proxy.onrender.com/api/';
            const targetUrl = `graphql/`;

            const myHeaders = new Headers();
            myHeaders.append("content-type", "application/json");
            myHeaders.append("origin", window.location.origin);
            myHeaders.append("x-requested-with", "XMLHttpRequest");

            // Added recentSubmissionList to fetch both Accepted and Wrong submissions (max 20)
            const graphql = JSON.stringify({
                query: `
                    query userSessionProgress($username: String!) {
                        allQuestionsCount {
                            difficulty
                            count
                        }
                        matchedUser(username: $username) {
                            submitStats {
                                acSubmissionNum {
                                    difficulty
                                    count
                                    submissions
                                }
                            }
                        }
                        recentSubmissionList(username: $username, limit: 20) {
                            title
                            titleSlug
                            timestamp
                            statusDisplay
                            lang
                        }
                    }
                `,
                variables: { username: `${username}` }
            });

            const requestOptions = {
                method: "POST",
                headers: myHeaders,
                body: graphql,
                redirect: "follow"
            };

            const response = await fetch(proxyUrl + targetUrl, requestOptions);
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Error response:', errorText);
                throw new Error(`Unable to fetch the User details: ${response.status} ${response.statusText}`);
            }

            const parsedData = await response.json();
            if (!parsedData.data || !parsedData.data.matchedUser) {
                throw new Error("User not found");
            }

            displayUserData(parsedData);

        } catch (error) {
            console.error('Error:', error);
            statsContainer.innerHTML = `<p>No Data Found</p>`;
        } finally {
            searchButton.textContent = "Search";
            searchButton.disabled = false;
            loadingMessage.style.display = "none";
            statsContainer.style.display = "block";
            statsContainer.style.opacity = "0";
            setTimeout(() => {
                statsContainer.style.opacity = "1";
            }, 50);
            searchButton.style.display = "block";
        }
    }

    const updateProgress = (solved, total, label, circle) => {
        const progressDegree = (solved / total) * 100;
        circle.style.setProperty('--progress-degree', `${progressDegree}%`);
        label.textContent = `${solved}/${total}`;
    };

    // Helper to format Unix timestamp into Date and Time
    const formatTimestamp = (unixTimestamp) => {
        const dateObj = new Date(Number(unixTimestamp) * 1000);
        const date = dateObj.toLocaleDateString('en-CA'); // YYYY-MM-DD
        const time = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        return { date, time };
    };

    const displayUserData = (parsedData) => {
        const totalQues = parsedData.data.allQuestionsCount[0].count;
        const totalEasyQues = parsedData.data.allQuestionsCount[1].count;
        const totalMediumQues = parsedData.data.allQuestionsCount[2].count;
        const totalHardQues = parsedData.data.allQuestionsCount[3].count;

        const solvedTotalQues = parsedData.data.matchedUser.submitStats.acSubmissionNum[0].count;
        const solvedEasyQues = parsedData.data.matchedUser.submitStats.acSubmissionNum[1].count;
        const solvedMediumQues = parsedData.data.matchedUser.submitStats.acSubmissionNum[2].count;
        const solvedHardQues = parsedData.data.matchedUser.submitStats.acSubmissionNum[3].count;

        updateProgress(solvedTotalQues, totalQues, totalLabel, totalProgressCircle);
        updateProgress(solvedEasyQues, totalEasyQues, easyLabel, easyProgressCircle);
        updateProgress(solvedMediumQues, totalMediumQues, mediumLabel, mediumProgressCircle);
        updateProgress(solvedHardQues, totalHardQues, hardLabel, hardProgressCircle);

        const cardData = [
            { label: "Overall Submissions", value: parsedData.data.matchedUser.submitStats.acSubmissionNum[0].submissions },
            { label: "Overall Easy Submissions", value: parsedData.data.matchedUser.submitStats.acSubmissionNum[1].submissions },
            { label: "Overall Medium Submissions", value: parsedData.data.matchedUser.submitStats.acSubmissionNum[2].submissions },
            { label: "Overall Hard Submissions", value: parsedData.data.matchedUser.submitStats.acSubmissionNum[3].submissions },
        ];

        cardStatsContainer.innerHTML = cardData.map(
            data => `
                <div class='card'>
                    <h3>${data.label}</h3>
                    <p>${data.value}</p>
                </div>
            `
        ).join("");

        // Render Recent Submissions (Accepted + Wrong/Failed)
        const submissions = parsedData.data.recentSubmissionList || [];
        if (submissionsContainer) {
            if (submissions.length === 0) {
                submissionsContainer.innerHTML = `<p>No recent submissions found.</p>`;
            } else {
                const rows = submissions.map(sub => {
                    const { date, time } = formatTimestamp(sub.timestamp);
                    const isAccepted = sub.statusDisplay === 'Accepted';
                    const statusColor = isAccepted ? '#2cbb5d' : '#ef4743';

                    return `
                        <tr>
                            <td>
                                <a href="https://leetcode.com/problems/${sub.titleSlug}/" target="_blank" rel="noopener noreferrer">
                                    ${sub.title}
                                </a>
                            </td>
                            <td style="color: ${statusColor}; font-weight: bold;">${sub.statusDisplay}</td>
                            <td>${sub.lang}</td>
                            <td>${date}</td>
                            <td>${time}</td>
                        </tr>
                    `;
                }).join("");

                submissionsContainer.innerHTML = `
                    <h3>Recent Submissions (Latest 20)</h3>
                    <table class="submissions-table" style="width: 100%; border-collapse: collapse; text-align: left;">
                        <thead>
                            <tr>
                                <th>Problem</th>
                                <th>Result</th>
                                <th>Language</th>
                                <th>Date</th>
                                <th>Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows}
                        </tbody>
                    </table>
                `;
            }
        }
    };

    searchButton.addEventListener('click', () => {
        const username = usernameInput.value;
        if (validateUsername(username)) {
            fetchUserDetails(username);
        }
    });
});
